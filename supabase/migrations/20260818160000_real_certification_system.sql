-- Migration: 20260818160000_real_certification_system.sql
-- Description: Sistema de Certificação Real, Robusto e baseado em Dados Reais para o S.O.S Saber (Secured & Hardened)

-- 1. UPGRADE DA TABELA CERTIFICATES
ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS study_time_seconds integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completion_percentage numeric(5,2) DEFAULT 100.00,
  ADD COLUMN IF NOT EXISTS user_name_snapshot text,
  ADD COLUMN IF NOT EXISTS module_name_snapshot text,
  ADD COLUMN IF NOT EXISTS user_photo_snapshot text,
  ADD COLUMN IF NOT EXISTS revoked_at timestamptz,
  ADD COLUMN IF NOT EXISTS revoked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revocation_reason text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- Constraint Check em Status
ALTER TABLE public.certificates
  DROP CONSTRAINT IF EXISTS certificates_status_check;

ALTER TABLE public.certificates
  ADD CONSTRAINT certificates_status_check
  CHECK (status IN ('active', 'revoked', 'demo'));

-- Unique Constraints para Evitar Códigos e Emissões Duplicadas
ALTER TABLE public.certificates
  DROP CONSTRAINT IF EXISTS certificates_code_unique;

ALTER TABLE public.certificates
  ADD CONSTRAINT certificates_code_unique UNIQUE (code);

-- Índice único parcial para evitar duplicatas por usuário + módulo em certificados ativos/revogados
CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_unique_user_module
  ON public.certificates (user_id, module_id, kind)
  WHERE module_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_unique_user_final
  ON public.certificates (user_id, kind)
  WHERE kind = 'final';

-- Enable RLS
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Remove RLS antigas se existirem
DROP POLICY IF EXISTS "Public can view valid certificates by code" ON public.certificates;
DROP POLICY IF EXISTS "Users can view own certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admins can manage certificates" ON public.certificates;
DROP POLICY IF EXISTS "Public can view certificates for validation" ON public.certificates;
DROP POLICY IF EXISTS "Users can insert own certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admins can update certificates" ON public.certificates;

-- POLÍTICAS RLS SEGURAS E RESTRITAS
-- 1. Leitura: Usuários autenticados podem visualizar APENAS seus próprios certificados ou Admins/Staff.
-- A validação pública por código é feita estritamente via RPC `validate_certificate_code` para evitar varredura da tabela.
CREATE POLICY "Users can view own certificates"
  ON public.certificates FOR SELECT
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.platform_user_roles
      WHERE user_id = auth.uid() AND role IN ('super_admin', 'editor', 'moderator')
    )
  );

CREATE POLICY "Users can insert own certificates"
  ON public.certificates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update certificates"
  ON public.certificates FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.platform_user_roles
      WHERE user_id = auth.uid() AND role IN ('super_admin', 'editor')
    )
  );

-- =========================================================
-- DROP DE FUNÇÕES ANTERIORES PARA EVITAR ERRO DE RETURN TYPE (42P13)
-- =========================================================
DROP FUNCTION IF EXISTS public.calculate_module_completion_status(uuid, uuid);
DROP FUNCTION IF EXISTS public.check_certificate_eligibility(uuid, uuid);
DROP FUNCTION IF EXISTS public.generate_unique_certificate_code(text, text);
DROP FUNCTION IF EXISTS public.issue_module_certificate(uuid);
DROP FUNCTION IF EXISTS public.check_final_certificate_eligibility(uuid);
DROP FUNCTION IF EXISTS public.issue_final_certificate();
DROP FUNCTION IF EXISTS public.validate_certificate_code(text);
DROP FUNCTION IF EXISTS public.revoke_certificate(uuid, text);

-- =========================================================
-- 2. FUNÇÃO SQL: CÁLCULO REAL DE PROGRESSO DO MÓDULO
-- =========================================================
CREATE OR REPLACE FUNCTION public.calculate_module_completion_status(
  p_user_id uuid,
  p_module_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total_lessons integer := 0;
  v_completed_lessons integer := 0;
  v_total_videos integer := 0;
  v_completed_videos integer := 0;
  v_total_pdfs integer := 0;
  v_completed_pdfs integer := 0;
  
  v_best_quiz_attempt record;
  v_total_seconds_spent bigint := 0;
  
  v_completion_percentage numeric(5,2) := 0.00;
  v_is_all_lessons_completed boolean := false;
  v_is_all_videos_completed boolean := false;
  v_is_all_pdfs_completed boolean := false;
  v_is_quiz_passed boolean := false;
  v_quiz_score numeric(5,2) := 0.00;
  v_quiz_attempt_id uuid := NULL;
  v_quiz_completed_at timestamptz := NULL;
  v_quiz_correct_count integer := 0;
  v_quiz_total_count integer := 0;

  v_min_score numeric(5,2) := 70.00; -- Nota mínima padrão: 70%
BEGIN
  -- 1. Contagem total de aulas publicadas no módulo
  SELECT COUNT(*) INTO v_total_lessons
  FROM public.lessons
  WHERE module_id = p_module_id AND status = 'published';

  IF v_total_lessons > 0 THEN
    -- Contagem de aulas concluídas pelo usuário
    SELECT COUNT(DISTINCT lesson_id) INTO v_completed_lessons
    FROM public.lesson_progress
    WHERE user_id = p_user_id AND module_id = p_module_id AND reached_end = true;

    -- Porcentagem de aulas
    v_completion_percentage := ROUND((v_completed_lessons::numeric / v_total_lessons::numeric) * 100.00, 2);
    IF v_completed_lessons >= v_total_lessons THEN
      v_is_all_lessons_completed := true;
    END IF;
  ELSE
    v_completion_percentage := 100.00;
    v_is_all_lessons_completed := true;
  END IF;

  -- 2. Vídeos e PDFs
  SELECT COUNT(*) INTO v_total_videos
  FROM public.lessons
  WHERE module_id = p_module_id AND status = 'published' AND video_url IS NOT NULL AND video_url != '';

  IF v_total_videos > 0 THEN
    SELECT COUNT(DISTINCT lesson_id) INTO v_completed_videos
    FROM public.lesson_progress
    WHERE user_id = p_user_id AND module_id = p_module_id AND reached_end = true;

    IF v_completed_videos >= v_total_videos THEN
      v_is_all_videos_completed := true;
    END IF;
  ELSE
    v_is_all_videos_completed := true;
  END IF;

  SELECT COUNT(*) INTO v_total_pdfs
  FROM public.lessons
  WHERE module_id = p_module_id AND status = 'published' AND pdf_url IS NOT NULL AND pdf_url != '';

  IF v_total_pdfs > 0 THEN
    SELECT COUNT(DISTINCT lesson_id) INTO v_completed_pdfs
    FROM public.lesson_step_progress
    WHERE user_id = p_user_id AND module_id = p_module_id AND step = 'pdf' AND completed_at IS NOT NULL;

    IF v_completed_pdfs >= v_total_pdfs THEN
      v_is_all_pdfs_completed := true;
    END IF;
  ELSE
    v_is_all_pdfs_completed := true;
  END IF;

  -- 3. Melhor tentativa no Simulado Final do Módulo
  SELECT id, score, passed, created_at, correct_count, total_count
  INTO v_best_quiz_attempt
  FROM public.quiz_attempts
  WHERE user_id = p_user_id AND module_id = p_module_id
  ORDER BY score DESC, created_at DESC
  LIMIT 1;

  IF v_best_quiz_attempt.id IS NOT NULL THEN
    v_quiz_score := v_best_quiz_attempt.score;
    v_quiz_attempt_id := v_best_quiz_attempt.id;
    v_quiz_completed_at := v_best_quiz_attempt.created_at;
    v_quiz_correct_count := COALESCE(v_best_quiz_attempt.correct_count, 0);
    v_quiz_total_count := COALESCE(v_best_quiz_attempt.total_count, 0);

    IF v_quiz_score >= v_min_score THEN
      v_is_quiz_passed := true;
    END IF;
  END IF;

  -- 4. Tempo total de estudo efetivamente registrado (em segundos)
  SELECT COALESCE(SUM(seconds_spent), 0) INTO v_total_seconds_spent
  FROM (
    SELECT seconds_spent FROM public.lesson_progress WHERE user_id = p_user_id AND module_id = p_module_id
    UNION ALL
    SELECT seconds_spent FROM public.lesson_step_progress WHERE user_id = p_user_id AND module_id = p_module_id
  ) s;

  RETURN jsonb_build_object(
    'module_id', p_module_id,
    'total_lessons', v_total_lessons,
    'completed_lessons', v_completed_lessons,
    'completion_percentage', v_completion_percentage,
    'is_all_lessons_completed', v_is_all_lessons_completed,
    'total_videos', v_total_videos,
    'completed_videos', v_completed_videos,
    'is_all_videos_completed', v_is_all_videos_completed,
    'total_pdfs', v_total_pdfs,
    'completed_pdfs', v_completed_pdfs,
    'is_all_pdfs_completed', v_is_all_pdfs_completed,
    'has_quiz_attempt', (v_best_quiz_attempt.id IS NOT NULL),
    'is_quiz_passed', v_is_quiz_passed,
    'quiz_score', v_quiz_score,
    'quiz_correct_count', v_quiz_correct_count,
    'quiz_total_count', v_quiz_total_count,
    'quiz_attempt_id', v_quiz_attempt_id,
    'quiz_completed_at', v_quiz_completed_at,
    'min_required_score', v_min_score,
    'study_time_seconds', v_total_seconds_spent
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.calculate_module_completion_status(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_module_completion_status(uuid, uuid) TO authenticated;


-- =========================================================
-- 3. FUNÇÃO SQL: CHECAGEM DE ELEGIBILIDADE DE MÓDULO
-- =========================================================
CREATE OR REPLACE FUNCTION public.check_certificate_eligibility(
  p_user_id uuid,
  p_module_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status jsonb;
  v_missing jsonb := '[]'::jsonb;
  v_eligible boolean := true;
BEGIN
  v_status := public.calculate_module_completion_status(p_user_id, p_module_id);

  IF NOT (v_status->>'is_all_lessons_completed')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array(
      format('Aulas pendentes (%s de %s concluídas)', v_status->>'completed_lessons', v_status->>'total_lessons')
    );
  END IF;

  IF NOT (v_status->>'is_all_pdfs_completed')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array(
      format('PDFs obrigatórios pendentes (%s de %s lidos)', v_status->>'completed_pdfs', v_status->>'total_pdfs')
    );
  END IF;

  IF NOT (v_status->>'has_quiz_attempt')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array('Simulado final do módulo ainda não foi realizado');
  ELSIF NOT (v_status->>'is_quiz_passed')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array(
      format('Aproveitamento no simulado (%s%%) é inferior à nota mínima necessária (%s%%)', v_status->>'quiz_score', v_status->>'min_required_score')
    );
  END IF;

  RETURN jsonb_build_object(
    'eligible', v_eligible,
    'module_id', p_module_id,
    'missing_requirements', v_missing,
    'status_details', v_status
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_certificate_eligibility(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_certificate_eligibility(uuid, uuid) TO authenticated;


-- =========================================================
-- 4. FUNÇÃO SQL: GERADOR DE CÓDIGO ÚNICO IMPREVISÍVEL
-- =========================================================
CREATE OR REPLACE FUNCTION public.generate_unique_certificate_code(
  p_kind text,
  p_module_slug text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_year text := to_char(now(), 'YYYY');
  v_hex text;
  v_code text;
  v_exists boolean := true;
  v_counter integer := 0;
BEGIN
  WHILE v_exists AND v_counter < 100 LOOP
    v_counter := v_counter + 1;
    v_hex := upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6));
    
    IF p_kind = 'final' THEN
      v_code := format('SOS-%s-FINAL-%s', v_year, v_hex);
    ELSE
      v_code := format('SOS-%s-M%s', v_year, v_hex);
    END IF;

    SELECT EXISTS(SELECT 1 FROM public.certificates WHERE code = v_code) INTO v_exists;
  END LOOP;

  RETURN v_code;
END;
$$;


-- =========================================================
-- 5. FUNÇÃO SQL: EMISSÃO SEGURA DE CERTIFICADO DE MÓDULO
-- =========================================================
CREATE OR REPLACE FUNCTION public.issue_module_certificate(
  p_module_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_eligibility jsonb;
  v_existing record;
  v_profile record;
  v_module record;
  v_code text;
  v_status_details jsonb;
  v_quiz_score numeric(5,2);
  v_study_time integer;
  v_new_cert record;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  -- 1. Verificar se já existe certificado emitido para este módulo
  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_user_id AND module_id = p_module_id AND kind = 'module' AND status = 'active';

  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_issued', true,
      'certificate', row_to_json(v_existing)
    );
  END IF;

  -- 2. Verificar Elegibilidade no Backend
  v_eligibility := public.check_certificate_eligibility(v_user_id, p_module_id);
  IF NOT (v_eligibility->>'eligible')::boolean THEN
    RAISE EXCEPTION 'Aluno não cumpre todos os requisitos para emissão do certificado. Requisitos pendentes: %', v_eligibility->>'missing_requirements';
  END IF;

  -- 3. Obter dados de snapshot do Perfil e do Módulo
  SELECT full_name, avatar_url INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  SELECT title, slug INTO v_module
  FROM public.modules
  WHERE id = p_module_id;

  v_status_details := v_eligibility->'status_details';
  v_quiz_score := (v_status_details->>'quiz_score')::numeric;
  v_study_time := (v_status_details->>'study_time_seconds')::integer;

  -- 4. Gerar Código Único Imprevisível
  v_code := public.generate_unique_certificate_code('module', v_module.slug);

  -- 5. Inserir Certificado com Snapshot Histórico
  INSERT INTO public.certificates (
    user_id,
    module_id,
    kind,
    code,
    score,
    hours,
    study_time_seconds,
    completion_percentage,
    user_name_snapshot,
    module_name_snapshot,
    user_photo_snapshot,
    status,
    issued_at
  ) VALUES (
    v_user_id,
    p_module_id,
    'module',
    v_code,
    ROUND(v_quiz_score),
    GREATEST(1, ROUND(v_study_time / 3600.0)),
    v_study_time,
    100.00,
    COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
    COALESCE(v_module.title, 'Módulo Educacional'),
    v_profile.avatar_url,
    'active',
    now()
  )
  RETURNING * INTO v_new_cert;

  RETURN jsonb_build_object(
    'success', true,
    'already_issued', false,
    'certificate', row_to_json(v_new_cert)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated;


-- =========================================================
-- 6. FUNÇÃO SQL: CHECAGEM E EMISSÃO DO CERTIFICADO FINAL
-- =========================================================
CREATE OR REPLACE FUNCTION public.check_final_certificate_eligibility(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total_required_modules integer := 0;
  v_completed_modules integer := 0;
  v_total_study_seconds bigint := 0;
  v_total_quiz_correct bigint := 0;
  v_total_quiz_count bigint := 0;
  v_avg_score numeric(5,2) := 0.00;
  v_mod record;
  v_mod_status jsonb;
  v_is_eligible boolean := true;
  v_pending_modules jsonb := '[]'::jsonb;
BEGIN
  -- Buscar todos os módulos publicados obrigatórios
  FOR v_mod IN
    SELECT id, title FROM public.modules WHERE status = 'published' ORDER BY order_index
  LOOP
    v_total_required_modules := v_total_required_modules + 1;
    v_mod_status := public.calculate_module_completion_status(p_user_id, v_mod.id);

    IF (v_mod_status->>'is_all_lessons_completed')::boolean AND (v_mod_status->>'is_quiz_passed')::boolean THEN
      v_completed_modules := v_completed_modules + 1;
      v_total_study_seconds := v_total_study_seconds + (v_mod_status->>'study_time_seconds')::bigint;
      v_total_quiz_correct := v_total_quiz_correct + (v_mod_status->>'quiz_correct_count')::bigint;
      v_total_quiz_count := v_total_quiz_count + (v_mod_status->>'quiz_total_count')::bigint;
    ELSE
      v_is_eligible := false;
      v_pending_modules := v_pending_modules || jsonb_build_array(v_mod.title);
    END IF;
  END LOOP;

  IF v_total_quiz_count > 0 THEN
    v_avg_score := ROUND((v_total_quiz_correct::numeric / v_total_quiz_count::numeric) * 100.00, 2);
  END IF;

  RETURN jsonb_build_object(
    'eligible', (v_completed_modules >= v_total_required_modules AND v_total_required_modules > 0),
    'total_required_modules', v_total_required_modules,
    'completed_modules', v_completed_modules,
    'pending_modules', v_pending_modules,
    'total_study_time_seconds', v_total_study_seconds,
    'overall_score_percentage', v_avg_score
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_final_certificate_eligibility(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_final_certificate_eligibility(uuid) TO authenticated;


CREATE OR REPLACE FUNCTION public.issue_final_certificate()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_eligibility jsonb;
  v_existing record;
  v_profile record;
  v_code text;
  v_new_cert record;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  -- 1. Verificar se já possui certificado final emitido
  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_user_id AND kind = 'final' AND status = 'active';

  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_issued', true,
      'certificate', row_to_json(v_existing)
    );
  END IF;

  -- 2. Validar elegibilidade da formação completa
  v_eligibility := public.check_final_certificate_eligibility(v_user_id);
  IF NOT (v_eligibility->>'eligible')::boolean THEN
    RAISE EXCEPTION 'Aluno não concluiu todos os módulos necessários para a emissão do Certificado Final.';
  END IF;

  -- 3. Obter Perfil
  SELECT full_name, avatar_url INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id;

  -- 4. Gerar Código Único
  v_code := public.generate_unique_certificate_code('final');

  -- 5. Inserir Certificado Final
  INSERT INTO public.certificates (
    user_id,
    module_id,
    kind,
    code,
    score,
    hours,
    study_time_seconds,
    completion_percentage,
    user_name_snapshot,
    module_name_snapshot,
    user_photo_snapshot,
    status,
    issued_at
  ) VALUES (
    v_user_id,
    NULL,
    'final',
    v_code,
    ROUND((v_eligibility->>'overall_score_percentage')::numeric),
    GREATEST(1, ROUND((v_eligibility->>'total_study_time_seconds')::numeric / 3600.0)),
    (v_eligibility->>'total_study_time_seconds')::integer,
    100.00,
    COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
    'Formação Integral em Primeiros Socorros & Atendimento Pré-Hospitalar',
    v_profile.avatar_url,
    'active',
    now()
  )
  RETURNING * INTO v_new_cert;

  RETURN jsonb_build_object(
    'success', true,
    'already_issued', false,
    'certificate', row_to_json(v_new_cert)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.issue_final_certificate() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_final_certificate() TO authenticated;


-- =========================================================
-- 7. FUNÇÃO SQL: VALIDAÇÃO PÚBLICA DE CERTIFICADO POR CÓDIGO
-- =========================================================
CREATE OR REPLACE FUNCTION public.validate_certificate_code(
  p_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cert record;
BEGIN
  SELECT 
    c.id,
    c.code,
    c.kind,
    c.status,
    c.score,
    c.hours,
    c.study_time_seconds,
    c.issued_at,
    c.user_name_snapshot,
    c.module_name_snapshot,
    c.user_photo_snapshot,
    c.revoked_at,
    c.revocation_reason
  INTO v_cert
  FROM public.certificates c
  WHERE UPPER(c.code) = UPPER(TRIM(p_code));

  IF v_cert.id IS NULL THEN
    RETURN jsonb_build_object(
      'found', false,
      'status', 'NOT_FOUND',
      'message', 'Certificado não encontrado. Verifique o código informado.'
    );
  END IF;

  IF v_cert.status = 'revoked' THEN
    RETURN jsonb_build_object(
      'found', true,
      'status', 'REVOKED',
      'code', v_cert.code,
      'revoked_at', v_cert.revoked_at,
      'revocation_reason', COALESCE(v_cert.revocation_reason, 'Documento revogado pela administração.'),
      'message', 'Este certificado foi revogado pela administração.'
    );
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'status', 'ACTIVE',
    'id', v_cert.id,
    'code', v_cert.code,
    'kind', v_cert.kind,
    'student_name', COALESCE(v_cert.user_name_snapshot, 'Aluno S.O.S Saber'),
    'student_photo', v_cert.user_photo_snapshot,
    'module_name', COALESCE(v_cert.module_name_snapshot, 'Curso de Primeiros Socorros'),
    'score', v_cert.score,
    'hours', v_cert.hours,
    'study_time_seconds', v_cert.study_time_seconds,
    'issued_at', v_cert.issued_at,
    'message', 'Certificado Válido e Autêntico.'
  );
END;
$$;

-- Esta função é propositadamente pública (anon e authenticated) para consulta pública de autenticidade por código único.
GRANT EXECUTE ON FUNCTION public.validate_certificate_code(text) TO anon, authenticated;


-- =========================================================
-- 8. FUNÇÃO SQL: REVOGAÇÃO ADMINISTRATIVA DE CERTIFICADO
-- =========================================================
CREATE OR REPLACE FUNCTION public.revoke_certificate(
  p_certificate_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_id uuid;
  v_updated record;
BEGIN
  v_admin_id := auth.uid();
  IF NOT EXISTS (
    SELECT 1 FROM public.platform_user_roles
    WHERE user_id = v_admin_id AND role IN ('super_admin', 'editor')
  ) THEN
    RAISE EXCEPTION 'Acesso negado. Apenas administradores podem revogar certificados.';
  END IF;

  UPDATE public.certificates
  SET 
    status = 'revoked',
    revoked_at = now(),
    revoked_by = v_admin_id,
    revocation_reason = p_reason
  WHERE id = p_certificate_id
  RETURNING * INTO v_updated;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Certificado não encontrado.';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'certificate', row_to_json(v_updated)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.revoke_certificate(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_certificate(uuid, text) TO authenticated;
