-- Conclusão de aulas pelo servidor.
--
-- Problema corrigido: o aluno gravava o progresso com upsert direto nas tabelas.
-- Os gatilhos BEFORE INSERT zeravam completed_at/reached_end e limitavam
-- seconds_spent, e no upsert esses valores reduzidos chegam ao UPDATE via
-- EXCLUDED. Resultado: nenhuma etapa, aula ou revisão era concluída por alunos
-- (moderadores/super_admin escapavam por is_publisher()), e o certificado nunca
-- ficava disponível.
--
-- Agora o aluno chama RPCs SECURITY DEFINER que validam o tempo pelo relógio do
-- servidor (desde a abertura da aula) e gravam o progresso. Os gatilhos seguem
-- protegendo escritas diretas nas tabelas, mas confiam nas escritas feitas por
-- essas RPCs (flag de transação app.progress_rpc, que o cliente não consegue
-- definir pela API).

-- 1. Gatilhos: confiar nas escritas das RPCs de progresso -------------------

CREATE OR REPLACE FUNCTION public.validate_lesson_step_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_dur int;
  v_pdf_pages int;
  v_prev int := 0;
  v_prev_pages int := 0;
  v_prev_completed timestamptz := NULL;
  v_elapsed int := 0;
  v_max_pages_step int := 1;
  v_ok boolean := false;
BEGIN
  IF current_setting('app.progress_rpc', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF is_publisher() OR auth.uid() IS NULL THEN
    NEW.user_id := COALESCE(NEW.user_id, auth.uid());
    RETURN NEW;
  END IF;

  NEW.user_id := auth.uid();

  SELECT COALESCE(l.video_duration_seconds, 0), COALESCE(l.pdf_pages, 0)
  INTO v_dur, v_pdf_pages
  FROM public.lessons l
  JOIN public.modules m ON m.id = l.module_id
  WHERE l.id = NEW.lesson_id
    AND l.status = 'published'
    AND m.status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'lesson is not published';
  END IF;

  NEW.total_pages := COALESCE(NULLIF(v_pdf_pages, 0), GREATEST(COALESCE(NEW.total_pages, 1), 1));

  IF TG_OP = 'INSERT' THEN
    NEW.seconds_spent := LEAST(GREATEST(COALESCE(NEW.seconds_spent, 0), 0), 5);
    NEW.pages_read := LEAST(GREATEST(COALESCE(NEW.pages_read, 0), 0), 1);
    NEW.completed_at := NULL;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  v_prev := COALESCE(OLD.seconds_spent, 0);
  v_prev_pages := COALESCE(OLD.pages_read, 0);
  v_prev_completed := OLD.completed_at;
  v_elapsed := GREATEST(0, EXTRACT(EPOCH FROM (now() - COALESCE(OLD.updated_at, OLD.created_at, now())))::int);

  NEW.seconds_spent := LEAST(
    GREATEST(COALESCE(NEW.seconds_spent, 0), v_prev),
    v_prev + LEAST(v_elapsed + 5, 300)
  );

  v_max_pages_step := GREATEST(1, LEAST(v_elapsed / 2, 20));
  NEW.pages_read := LEAST(
    GREATEST(COALESCE(NEW.pages_read, 0), v_prev_pages),
    LEAST(v_prev_pages + v_max_pages_step, NEW.total_pages)
  );

  NEW.updated_at := now();

  v_ok := CASE
    WHEN NEW.step = 'video' THEN NEW.seconds_spent >= CASE WHEN v_dur > 0 THEN GREATEST(30, (v_dur * 0.8)::int) ELSE 30 END
    WHEN NEW.step = 'pdf' THEN NEW.seconds_spent >= 30 AND NEW.pages_read >= GREATEST(COALESCE(NEW.total_pages, 1), 1)
    ELSE NEW.seconds_spent >= 15
  END;

  IF v_ok THEN
    NEW.completed_at := COALESCE(v_prev_completed, now());
  ELSE
    NEW.completed_at := v_prev_completed;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_lesson_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_kind text; v_dur int; v_prev int := 0; v_required int; v_prev_completed timestamptz;
BEGIN
  IF current_setting('app.progress_rpc', true) = 'on' THEN
    RETURN NEW;
  END IF;

  IF is_publisher() OR auth.uid() IS NULL THEN
    NEW.user_id := COALESCE(NEW.user_id, auth.uid());
    RETURN NEW;
  END IF;
  NEW.user_id := COALESCE(auth.uid(), NEW.user_id);

  SELECT l.kind::text, COALESCE(l.video_duration_seconds, 0) INTO v_kind, v_dur
  FROM public.lessons l WHERE l.id = NEW.lesson_id;

  IF TG_OP = 'UPDATE' THEN
    v_prev := COALESCE(OLD.seconds_spent, 0);
    v_prev_completed := OLD.completed_at;
  END IF;

  NEW.seconds_spent := LEAST(GREATEST(COALESCE(NEW.seconds_spent, 0), v_prev), v_prev + 3600);
  v_required := CASE WHEN v_kind = 'video' AND v_dur > 0 THEN GREATEST(30, (v_dur * 0.8)::int) ELSE 60 END;

  NEW.reached_end := COALESCE(NEW.reached_end, false) AND NEW.seconds_spent >= v_required;

  IF NEW.reached_end THEN
    NEW.completed_at := COALESCE(v_prev_completed, NEW.completed_at, now());
  ELSE
    NEW.completed_at := v_prev_completed;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_lesson_step_progress() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_lesson_step_progress() TO service_role;
REVOKE ALL ON FUNCTION public.validate_lesson_progress() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_lesson_progress() TO service_role;

-- 2. RPCs de progresso do aluno ---------------------------------------------

-- Abre a aula: registra o início da etapa de vídeo (base do relógio do servidor).
CREATE OR REPLACE FUNCTION public.start_lesson(p_lesson_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_module uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;

  SELECT l.module_id INTO v_module
  FROM public.lessons l JOIN public.modules m ON m.id = l.module_id
  WHERE l.id = p_lesson_id AND l.status = 'published' AND m.status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'Aula indisponível.'; END IF;

  PERFORM set_config('app.progress_rpc', 'on', true);

  INSERT INTO public.lesson_step_progress (user_id, lesson_id, module_id, step)
  VALUES (v_uid, p_lesson_id, v_module, 'video')
  ON CONFLICT (user_id, lesson_id, step) DO NOTHING;

  INSERT INTO public.lesson_progress (user_id, lesson_id, module_id, last_seen_at)
  VALUES (v_uid, p_lesson_id, v_module, now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET last_seen_at = now();

  PERFORM set_config('app.progress_rpc', 'off', true);
END;
$$;

-- Conclui a etapa 'video' (exige 80% da duração, mínimo 30s, desde a abertura)
-- ou 'interaction' (exige o vídeo concluído). Devolve {completed, remaining_seconds}.
CREATE OR REPLACE FUNCTION public.complete_lesson_step(p_lesson_id uuid, p_step text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_module uuid;
  v_dur int;
  v_required int;
  v_elapsed int;
  v_row public.lesson_step_progress%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;
  IF p_step NOT IN ('video', 'interaction') THEN RAISE EXCEPTION 'Etapa inválida: %', p_step; END IF;

  SELECT l.module_id, COALESCE(l.video_duration_seconds, 0) INTO v_module, v_dur
  FROM public.lessons l JOIN public.modules m ON m.id = l.module_id
  WHERE l.id = p_lesson_id AND l.status = 'published' AND m.status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'Aula indisponível.'; END IF;

  IF p_step = 'interaction' AND NOT EXISTS (
    SELECT 1 FROM public.lesson_step_progress
    WHERE user_id = v_uid AND lesson_id = p_lesson_id AND step = 'video' AND completed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Conclua o vídeo antes da atividade.';
  END IF;

  PERFORM set_config('app.progress_rpc', 'on', true);

  INSERT INTO public.lesson_step_progress (user_id, lesson_id, module_id, step)
  VALUES (v_uid, p_lesson_id, v_module, p_step)
  ON CONFLICT (user_id, lesson_id, step) DO NOTHING;

  SELECT * INTO v_row FROM public.lesson_step_progress
  WHERE user_id = v_uid AND lesson_id = p_lesson_id AND step = p_step
  FOR UPDATE;

  IF v_row.completed_at IS NOT NULL THEN
    PERFORM set_config('app.progress_rpc', 'off', true);
    RETURN jsonb_build_object('completed', true, 'remaining_seconds', 0);
  END IF;

  v_elapsed := GREATEST(0, EXTRACT(EPOCH FROM (now() - v_row.created_at))::int);

  IF p_step = 'video' THEN
    v_required := CASE WHEN v_dur > 0 THEN GREATEST(30, (v_dur * 0.8)::int) ELSE 30 END;
    IF v_elapsed < v_required THEN
      UPDATE public.lesson_step_progress
      SET seconds_spent = GREATEST(seconds_spent, v_elapsed), updated_at = now()
      WHERE id = v_row.id;
      PERFORM set_config('app.progress_rpc', 'off', true);
      RETURN jsonb_build_object('completed', false, 'remaining_seconds', v_required - v_elapsed);
    END IF;
    UPDATE public.lesson_step_progress
    SET seconds_spent = GREATEST(seconds_spent, LEAST(v_elapsed, GREATEST(v_dur, v_required))),
        completed_at = now(), updated_at = now()
    WHERE id = v_row.id;
  ELSE
    UPDATE public.lesson_step_progress
    SET seconds_spent = GREATEST(seconds_spent, LEAST(v_elapsed, 600)),
        completed_at = now(), updated_at = now()
    WHERE id = v_row.id;
  END IF;

  PERFORM set_config('app.progress_rpc', 'off', true);
  RETURN jsonb_build_object('completed', true, 'remaining_seconds', 0);
END;
$$;

-- Finaliza a aula: exige vídeo e atividade concluídos; grava a etapa 'complete'
-- e lesson_progress.completed_at (o que conta para o certificado).
CREATE OR REPLACE FUNCTION public.complete_lesson(p_lesson_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_module uuid;
  v_seconds int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;

  SELECT l.module_id INTO v_module
  FROM public.lessons l JOIN public.modules m ON m.id = l.module_id
  WHERE l.id = p_lesson_id AND l.status = 'published' AND m.status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'Aula indisponível.'; END IF;

  IF (SELECT COUNT(*) FROM public.lesson_step_progress
      WHERE user_id = v_uid AND lesson_id = p_lesson_id
        AND step IN ('video', 'interaction') AND completed_at IS NOT NULL) < 2 THEN
    RAISE EXCEPTION 'Conclua o vídeo e a atividade antes de finalizar a aula.';
  END IF;

  SELECT COALESCE(SUM(seconds_spent), 0) INTO v_seconds
  FROM public.lesson_step_progress
  WHERE user_id = v_uid AND lesson_id = p_lesson_id AND step IN ('video', 'interaction');

  PERFORM set_config('app.progress_rpc', 'on', true);

  INSERT INTO public.lesson_step_progress (user_id, lesson_id, module_id, step, completed_at)
  VALUES (v_uid, p_lesson_id, v_module, 'complete', now())
  ON CONFLICT (user_id, lesson_id, step)
  DO UPDATE SET completed_at = COALESCE(public.lesson_step_progress.completed_at, now()), updated_at = now();

  INSERT INTO public.lesson_progress (user_id, lesson_id, module_id, seconds_spent, reached_end, completed_at, last_seen_at)
  VALUES (v_uid, p_lesson_id, v_module, v_seconds, true, now(), now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET
    seconds_spent = GREATEST(public.lesson_progress.seconds_spent, EXCLUDED.seconds_spent),
    reached_end = true,
    completed_at = COALESCE(public.lesson_progress.completed_at, now()),
    last_seen_at = now();

  PERFORM set_config('app.progress_rpc', 'off', true);
  RETURN jsonb_build_object('completed', true);
END;
$$;

-- Conclui a revisão do módulo: exige todas as aulas publicadas concluídas.
CREATE OR REPLACE FUNCTION public.complete_module_review(p_module_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_last_lesson uuid;
  v_pending int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado.' USING ERRCODE = '42501'; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.modules WHERE id = p_module_id AND status = 'published') THEN
    RAISE EXCEPTION 'Módulo indisponível.';
  END IF;

  SELECT COUNT(*) INTO v_pending
  FROM public.lessons l
  WHERE l.module_id = p_module_id AND l.status = 'published'
    AND NOT EXISTS (
      SELECT 1 FROM public.lesson_progress lp
      WHERE lp.lesson_id = l.id AND lp.user_id = v_uid AND lp.completed_at IS NOT NULL
    );
  IF v_pending > 0 THEN
    RAISE EXCEPTION 'Conclua todas as aulas do módulo antes da revisão (% pendente(s)).', v_pending;
  END IF;

  SELECT id INTO v_last_lesson FROM public.lessons
  WHERE module_id = p_module_id AND status = 'published'
  ORDER BY order_index DESC, created_at DESC
  LIMIT 1;
  IF v_last_lesson IS NULL THEN RAISE EXCEPTION 'Módulo sem aulas publicadas.'; END IF;

  PERFORM set_config('app.progress_rpc', 'on', true);

  INSERT INTO public.lesson_step_progress (user_id, lesson_id, module_id, step, completed_at)
  VALUES (v_uid, v_last_lesson, p_module_id, 'module_review', now())
  ON CONFLICT (user_id, lesson_id, step)
  DO UPDATE SET completed_at = COALESCE(public.lesson_step_progress.completed_at, now()), updated_at = now();

  PERFORM set_config('app.progress_rpc', 'off', true);
  RETURN jsonb_build_object('completed', true);
END;
$$;

REVOKE ALL ON FUNCTION public.start_lesson(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_lesson(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_lesson_step(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_lesson_step(uuid, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_lesson(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_lesson(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_module_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_module_review(uuid) TO authenticated, service_role;
