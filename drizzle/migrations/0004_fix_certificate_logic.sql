-- Corrige a lógica do sistema de certificados:
-- * nota mínima única de 85% (a mesma usada em submit_quiz_attempt)
-- * só contam aulas publicadas do módulo; etapa PDF aposentada não é mais exigida
-- * RPCs de elegibilidade para o próprio aluno (auth.uid()), sem userId vindo do cliente
-- * emissão idempotente com lock, e mensagem clara quando o certificado foi revogado
-- * revoke_certificate executável por usuários autenticados (a função valida o papel)

CREATE OR REPLACE FUNCTION public.calculate_module_completion_status(p_user_id uuid, p_module_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  c_min_score constant numeric(5,2) := 85.00;
  v_total_lessons integer := 0;
  v_completed_lessons integer := 0;
  v_total_videos integer := 0;
  v_completed_videos integer := 0;
  v_pct numeric(5,2) := 100.00;
  v_best record;
  v_has_attempt boolean := false;
  v_seconds bigint := 0;
BEGIN
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE s.done),
    COUNT(*) FILTER (WHERE s.has_video),
    COUNT(*) FILTER (WHERE s.has_video AND s.done)
  INTO v_total_lessons, v_completed_lessons, v_total_videos, v_completed_videos
  FROM (
    SELECT
      COALESCE(l.video_url, '') <> '' AS has_video,
      EXISTS (
        SELECT 1 FROM public.lesson_progress lp
        WHERE lp.lesson_id = l.id AND lp.user_id = p_user_id AND lp.completed_at IS NOT NULL
      ) AS done
    FROM public.lessons l
    WHERE l.module_id = p_module_id AND l.status = 'published'
  ) s;

  IF v_total_lessons > 0 THEN
    v_pct := ROUND((v_completed_lessons::numeric / v_total_lessons) * 100.00, 2);
  END IF;

  SELECT id, score, created_at, correct_count, total_count
  INTO v_best
  FROM public.quiz_attempts
  WHERE user_id = p_user_id AND module_id = p_module_id
  ORDER BY score DESC, created_at ASC
  LIMIT 1;
  v_has_attempt := FOUND;

  SELECT COALESCE(SUM(seconds_spent), 0) INTO v_seconds
  FROM (
    SELECT seconds_spent FROM public.lesson_progress WHERE user_id = p_user_id AND module_id = p_module_id
    UNION ALL
    SELECT seconds_spent FROM public.lesson_step_progress WHERE user_id = p_user_id AND module_id = p_module_id
  ) t;

  RETURN jsonb_build_object(
    'module_id', p_module_id,
    'total_lessons', v_total_lessons,
    'completed_lessons', v_completed_lessons,
    'completion_percentage', v_pct,
    'is_all_lessons_completed', v_completed_lessons >= v_total_lessons,
    'total_videos', v_total_videos,
    'completed_videos', v_completed_videos,
    'is_all_videos_completed', v_completed_videos >= v_total_videos,
    'has_quiz_attempt', v_has_attempt,
    'is_quiz_passed', v_has_attempt AND v_best.score >= c_min_score,
    'quiz_score', CASE WHEN v_has_attempt THEN v_best.score ELSE 0 END,
    'quiz_correct_count', CASE WHEN v_has_attempt THEN COALESCE(v_best.correct_count, 0) ELSE 0 END,
    'quiz_total_count', CASE WHEN v_has_attempt THEN COALESCE(v_best.total_count, 0) ELSE 0 END,
    'quiz_attempt_id', CASE WHEN v_has_attempt THEN v_best.id END,
    'quiz_completed_at', CASE WHEN v_has_attempt THEN v_best.created_at END,
    'min_required_score', c_min_score,
    'study_time_seconds', v_seconds
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.check_certificate_eligibility(p_user_id uuid, p_module_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status jsonb;
  v_missing jsonb := '[]'::jsonb;
BEGIN
  v_status := public.calculate_module_completion_status(p_user_id, p_module_id);

  IF NOT EXISTS (SELECT 1 FROM public.modules WHERE id = p_module_id AND status = 'published') THEN
    v_missing := v_missing || jsonb_build_array('Módulo indisponível para certificação');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.certificates
    WHERE user_id = p_user_id AND module_id = p_module_id AND kind = 'module' AND status = 'revoked'
  ) THEN
    v_missing := v_missing || jsonb_build_array('Certificado revogado pela administração');
  END IF;

  IF NOT (v_status->>'is_all_lessons_completed')::boolean THEN
    v_missing := v_missing || jsonb_build_array(
      format('Aulas pendentes (%s de %s concluídas)', v_status->>'completed_lessons', v_status->>'total_lessons'));
  END IF;

  IF NOT (v_status->>'has_quiz_attempt')::boolean THEN
    v_missing := v_missing || jsonb_build_array('Simulado final do módulo ainda não foi realizado');
  ELSIF NOT (v_status->>'is_quiz_passed')::boolean THEN
    v_missing := v_missing || jsonb_build_array(
      format('Aproveitamento no simulado (%s%%) é inferior à nota mínima necessária (%s%%)',
        ROUND((v_status->>'quiz_score')::numeric), ROUND((v_status->>'min_required_score')::numeric)));
  END IF;

  RETURN jsonb_build_object(
    'eligible', jsonb_array_length(v_missing) = 0,
    'module_id', p_module_id,
    'missing_requirements', v_missing,
    'status_details', v_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.check_final_certificate_eligibility(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total integer := 0;
  v_done integer := 0;
  v_seconds bigint := 0;
  v_correct bigint := 0;
  v_count bigint := 0;
  v_avg numeric(5,2) := 0.00;
  v_pending jsonb := '[]'::jsonb;
  v_mod record;
  v_st jsonb;
BEGIN
  FOR v_mod IN SELECT id, title FROM public.modules WHERE status = 'published' ORDER BY order_index LOOP
    v_total := v_total + 1;
    v_st := public.calculate_module_completion_status(p_user_id, v_mod.id);
    IF (v_st->>'is_all_lessons_completed')::boolean AND (v_st->>'is_quiz_passed')::boolean THEN
      v_done := v_done + 1;
      v_seconds := v_seconds + (v_st->>'study_time_seconds')::bigint;
      v_correct := v_correct + (v_st->>'quiz_correct_count')::bigint;
      v_count := v_count + (v_st->>'quiz_total_count')::bigint;
    ELSE
      v_pending := v_pending || jsonb_build_array(v_mod.title);
    END IF;
  END LOOP;

  IF v_count > 0 THEN
    v_avg := ROUND((v_correct::numeric / v_count) * 100.00, 2);
  END IF;

  RETURN jsonb_build_object(
    'eligible', v_total > 0 AND v_done = v_total
      AND NOT EXISTS (SELECT 1 FROM public.certificates WHERE user_id = p_user_id AND kind = 'final' AND status = 'revoked'),
    'total_required_modules', v_total,
    'completed_modules', v_done,
    'pending_modules', v_pending,
    'total_study_time_seconds', v_seconds,
    'overall_score_percentage', v_avg
  );
END;
$$;

-- Consultas do próprio aluno: o usuário vem do token, nunca do cliente.
CREATE OR REPLACE FUNCTION public.get_my_modules_certificate_eligibility()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_result jsonb := '{}'::jsonb;
  v_mod record;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;
  FOR v_mod IN SELECT id FROM public.modules WHERE status = 'published' LOOP
    v_result := v_result || jsonb_build_object(v_mod.id::text, public.check_certificate_eligibility(v_uid, v_mod.id));
  END LOOP;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_final_certificate_eligibility()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;
  RETURN public.check_final_certificate_eligibility(auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.issue_module_certificate(p_module_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.certificates%ROWTYPE;
  v_new public.certificates%ROWTYPE;
  v_elig jsonb;
  v_st jsonb;
  v_profile record;
  v_module record;
  v_seconds integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;

  -- Serializa emissões simultâneas do mesmo aluno/módulo (duplo clique, simulado + página).
  PERFORM pg_advisory_xact_lock(hashtextextended('cert:' || v_uid::text || ':' || p_module_id::text, 0));

  SELECT * INTO v_existing FROM public.certificates
  WHERE user_id = v_uid AND module_id = p_module_id AND kind = 'module'
  LIMIT 1;

  IF FOUND THEN
    IF v_existing.status = 'revoked' THEN
      RAISE EXCEPTION 'Este certificado foi revogado pela administração e não pode ser reemitido automaticamente.';
    END IF;
    RETURN jsonb_build_object('success', true, 'already_issued', true, 'certificate', row_to_json(v_existing));
  END IF;

  v_elig := public.check_certificate_eligibility(v_uid, p_module_id);
  IF NOT (v_elig->>'eligible')::boolean THEN
    RAISE EXCEPTION 'Requisitos pendentes para o certificado: %',
      (SELECT string_agg(value, '; ') FROM jsonb_array_elements_text(v_elig->'missing_requirements'));
  END IF;

  SELECT full_name, avatar_url INTO v_profile FROM public.profiles WHERE id = v_uid;
  SELECT title, slug INTO v_module FROM public.modules WHERE id = p_module_id;
  v_st := v_elig->'status_details';
  v_seconds := (v_st->>'study_time_seconds')::integer;

  INSERT INTO public.certificates (
    user_id, module_id, kind, code, score, hours, study_time_seconds, completion_percentage,
    user_name_snapshot, module_name_snapshot, user_photo_snapshot, status, issued_at
  ) VALUES (
    v_uid, p_module_id, 'module',
    public.generate_unique_certificate_code('module', v_module.slug),
    ROUND((v_st->>'quiz_score')::numeric),
    GREATEST(1, ROUND(v_seconds / 3600.0)),
    v_seconds,
    100.00,
    COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
    COALESCE(v_module.title, 'Módulo Educacional'),
    v_profile.avatar_url,
    'active',
    now()
  )
  RETURNING * INTO v_new;

  RETURN jsonb_build_object('success', true, 'already_issued', false, 'certificate', row_to_json(v_new));
END;
$$;

CREATE OR REPLACE FUNCTION public.issue_final_certificate()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.certificates%ROWTYPE;
  v_new public.certificates%ROWTYPE;
  v_elig jsonb;
  v_profile record;
  v_seconds integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('cert:' || v_uid::text || ':final', 0));

  SELECT * INTO v_existing FROM public.certificates
  WHERE user_id = v_uid AND kind = 'final'
  LIMIT 1;

  IF FOUND THEN
    IF v_existing.status = 'revoked' THEN
      RAISE EXCEPTION 'Este certificado foi revogado pela administração e não pode ser reemitido automaticamente.';
    END IF;
    RETURN jsonb_build_object('success', true, 'already_issued', true, 'certificate', row_to_json(v_existing));
  END IF;

  v_elig := public.check_final_certificate_eligibility(v_uid);
  IF NOT (v_elig->>'eligible')::boolean THEN
    RAISE EXCEPTION 'Conclua todos os módulos para emitir o Certificado Final. Pendentes: %',
      (SELECT string_agg(value, ', ') FROM jsonb_array_elements_text(v_elig->'pending_modules'));
  END IF;

  SELECT full_name, avatar_url INTO v_profile FROM public.profiles WHERE id = v_uid;
  v_seconds := (v_elig->>'total_study_time_seconds')::integer;

  INSERT INTO public.certificates (
    user_id, module_id, kind, code, score, hours, study_time_seconds, completion_percentage,
    user_name_snapshot, module_name_snapshot, user_photo_snapshot, status, issued_at
  ) VALUES (
    v_uid, NULL, 'final',
    public.generate_unique_certificate_code('final'),
    ROUND((v_elig->>'overall_score_percentage')::numeric),
    GREATEST(1, ROUND(v_seconds / 3600.0)),
    v_seconds,
    100.00,
    COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
    'Formação Integral em Primeiros Socorros & Atendimento Pré-Hospitalar',
    v_profile.avatar_url,
    'active',
    now()
  )
  RETURNING * INTO v_new;

  RETURN jsonb_build_object('success', true, 'already_issued', false, 'certificate', row_to_json(v_new));
END;
$$;

-- Funções internas: só service_role (e chamadas internas via SECURITY DEFINER).
REVOKE ALL ON FUNCTION public.calculate_module_completion_status(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_module_completion_status(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.check_certificate_eligibility(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_certificate_eligibility(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.check_final_certificate_eligibility(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_final_certificate_eligibility(uuid) TO service_role;

-- RPCs do aluno.
REVOKE ALL ON FUNCTION public.get_my_modules_certificate_eligibility() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_modules_certificate_eligibility() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_my_final_certificate_eligibility() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_final_certificate_eligibility() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.issue_final_certificate() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_final_certificate() TO authenticated, service_role;

-- revoke_certificate verifica internamente se auth.uid() é super_admin/editor.
REVOKE ALL ON FUNCTION public.revoke_certificate(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_certificate(uuid, text) TO authenticated, service_role;
