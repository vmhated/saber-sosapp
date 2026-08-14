
-- ============ 1. ADMIN INVITES: no public table read ============
DROP POLICY IF EXISTS "Anyone can view their own invite by token" ON public.admin_invites;

CREATE OR REPLACE FUNCTION public.get_invite_by_token(_token text)
RETURNS TABLE (email text, full_name text, role app_role, status text, expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.email, i.full_name, i.role, i.status, i.expires_at
  FROM public.admin_invites i
  WHERE i.token = _token AND i.status = 'pending' AND i.expires_at > now()
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.get_invite_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invite_by_token(text) TO anon, authenticated;

-- ============ 2. CHILD CONTENT TABLES: published parents only ============
DROP POLICY IF EXISTS "situations readable" ON public.lesson_situations;
CREATE POLICY "situations readable" ON public.lesson_situations FOR SELECT TO anon, authenticated
USING (
  is_content_staff() OR EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    WHERE l.id = lesson_situations.lesson_id AND l.status = 'published' AND m.status = 'published'
  )
);

DROP POLICY IF EXISTS "module reviews readable" ON public.module_reviews;
CREATE POLICY "module reviews readable" ON public.module_reviews FOR SELECT TO anon, authenticated
USING (
  is_content_staff() OR EXISTS (
    SELECT 1 FROM public.modules m WHERE m.id = module_reviews.module_id AND m.status = 'published'
  )
);

DROP POLICY IF EXISTS "references readable" ON public.content_references;
CREATE POLICY "references readable" ON public.content_references FOR SELECT TO anon, authenticated
USING (
  is_content_staff() OR (
    status = 'published' AND (
      (entity = 'lesson' AND EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = content_references.entity_id AND l.status = 'published'))
      OR (entity = 'module' AND EXISTS (SELECT 1 FROM public.modules m WHERE m.id = content_references.entity_id AND m.status = 'published'))
    )
  )
);

-- ============ 3. LESSON ACTIVITIES: hide answers, published only ============
DROP POLICY IF EXISTS "activities readable" ON public.lesson_activities;
CREATE POLICY "activities staff read" ON public.lesson_activities FOR SELECT TO authenticated
USING (is_content_staff());

CREATE OR REPLACE VIEW public.lesson_activities_public
WITH (security_invoker = off) AS
SELECT a.id, a.lesson_id, a.prompt, a.context, a.options, a.order_index, a.created_at, a.updated_at
FROM public.lesson_activities a
JOIN public.lessons l ON l.id = a.lesson_id
JOIN public.modules m ON m.id = l.module_id
WHERE l.status = 'published' AND m.status = 'published';
GRANT SELECT ON public.lesson_activities_public TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_lesson_activity(_activity_id uuid, _chosen integer)
RETURNS TABLE (correct boolean, correct_index integer, explanation text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (_chosen = a.correct_index), a.correct_index, a.explanation
  FROM public.lesson_activities a
  JOIN public.lessons l ON l.id = a.lesson_id
  WHERE a.id = _activity_id AND l.status = 'published'
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.check_lesson_activity(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_lesson_activity(uuid, integer) TO authenticated;

-- ============ 4. QUESTIONS: answers only for staff ============
DROP POLICY IF EXISTS "questions read" ON public.questions;
CREATE POLICY "questions staff read" ON public.questions FOR SELECT TO authenticated
USING (is_content_staff());

CREATE OR REPLACE VIEW public.questions_student
WITH (security_invoker = off) AS
SELECT q.id, q.module_id, q.prompt, q.options, q.context, q.category, q.difficulty, q.created_at
FROM public.questions q
WHERE q.active;
GRANT SELECT ON public.questions_student TO authenticated;

-- ============ 5. QUIZ ATTEMPTS: server-side grading only ============
DROP POLICY IF EXISTS "attempts owner insert" ON public.quiz_attempts;

CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(_module_id uuid, _answers jsonb)
RETURNS public.quiz_attempts
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_total int := 0;
  v_correct int := 0;
  v_details jsonb := '[]'::jsonb;
  v_score numeric;
  v_attempt public.quiz_attempts;
  r record;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  FOR r IN
    SELECT q.id, q.prompt, q.options, q.correct_index, q.explanation,
           COALESCE((a->>'chosen')::int, -1) AS chosen
    FROM jsonb_array_elements(_answers) a
    JOIN public.questions q ON q.id = (a->>'question_id')::uuid
    WHERE q.module_id = _module_id AND q.active
  LOOP
    v_total := v_total + 1;
    IF r.chosen = r.correct_index THEN v_correct := v_correct + 1; END IF;
    v_details := v_details || jsonb_build_object(
      'question_id', r.id, 'prompt', r.prompt, 'options', r.options,
      'chosen', r.chosen, 'correct_index', r.correct_index,
      'explanation', COALESCE(r.explanation, '')
    );
  END LOOP;

  IF v_total = 0 THEN RAISE EXCEPTION 'no valid questions submitted'; END IF;

  v_score := round((v_correct::numeric / v_total) * 100);

  INSERT INTO public.quiz_attempts (user_id, module_id, attempt_number, score, correct_count, total_count, passed, answers)
  VALUES (
    v_uid, _module_id,
    (SELECT COALESCE(MAX(attempt_number), 0) + 1 FROM public.quiz_attempts WHERE user_id = v_uid AND module_id = _module_id),
    v_score, v_correct, v_total, v_score >= 85, v_details
  )
  RETURNING * INTO v_attempt;

  RETURN v_attempt;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated;

-- ============ 6. CERTIFICATES: issued by server after validation ============
DROP POLICY IF EXISTS "certificates owner insert" ON public.certificates;

CREATE OR REPLACE FUNCTION public.issue_module_certificate(_module_id uuid)
RETURNS public.certificates
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_score numeric;
  v_hours numeric;
  v_cert public.certificates;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  SELECT MAX(score) INTO v_score
  FROM public.quiz_attempts
  WHERE user_id = v_uid AND module_id = _module_id AND passed;

  IF v_score IS NULL THEN RAISE EXCEPTION 'module assessment not passed'; END IF;

  IF EXISTS (SELECT 1 FROM public.lessons l
             WHERE l.module_id = _module_id AND l.status = 'published'
               AND NOT EXISTS (SELECT 1 FROM public.lesson_progress p
                               WHERE p.user_id = v_uid AND p.lesson_id = l.id AND p.completed_at IS NOT NULL))
  THEN RAISE EXCEPTION 'module lessons not completed'; END IF;

  SELECT GREATEST(round(COALESCE(m.estimated_minutes, 60)::numeric / 60, 1), 0.5)
  INTO v_hours FROM public.modules m WHERE m.id = _module_id;

  SELECT * INTO v_cert FROM public.certificates
  WHERE user_id = v_uid AND module_id = _module_id AND kind = 'module' LIMIT 1;

  IF v_cert.id IS NULL THEN
    INSERT INTO public.certificates (user_id, module_id, kind, score, hours)
    VALUES (v_uid, _module_id, 'module', v_score, v_hours)
    RETURNING * INTO v_cert;
  END IF;

  RETURN v_cert;
END;
$$;
REVOKE ALL ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated;

-- ============ 7. PROGRESS VALIDATION TRIGGERS ============
CREATE OR REPLACE FUNCTION public.validate_lesson_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_kind text; v_dur int; v_prev int := 0; v_required int; v_prev_completed timestamptz;
BEGIN
  IF is_publisher() THEN RETURN NEW; END IF;
  NEW.user_id := auth.uid();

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

DROP TRIGGER IF EXISTS validate_lesson_progress_trg ON public.lesson_progress;
CREATE TRIGGER validate_lesson_progress_trg
BEFORE INSERT OR UPDATE ON public.lesson_progress
FOR EACH ROW EXECUTE FUNCTION public.validate_lesson_progress();

CREATE OR REPLACE FUNCTION public.validate_lesson_step_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_dur int; v_pdf_pages int; v_prev int := 0; v_prev_pages int := 0;
  v_prev_completed timestamptz; v_ok boolean;
BEGIN
  IF is_publisher() THEN RETURN NEW; END IF;
  NEW.user_id := auth.uid();

  SELECT COALESCE(l.video_duration_seconds, 0), COALESCE(l.pdf_pages, 0) INTO v_dur, v_pdf_pages
  FROM public.lessons l WHERE l.id = NEW.lesson_id;

  IF TG_OP = 'UPDATE' THEN
    v_prev := COALESCE(OLD.seconds_spent, 0);
    v_prev_pages := COALESCE(OLD.pages_read, 0);
    v_prev_completed := OLD.completed_at;
  END IF;

  NEW.seconds_spent := LEAST(GREATEST(COALESCE(NEW.seconds_spent, 0), v_prev), v_prev + 3600);
  NEW.total_pages := COALESCE(NULLIF(v_pdf_pages, 0), NEW.total_pages);
  NEW.pages_read := LEAST(GREATEST(COALESCE(NEW.pages_read, 0), v_prev_pages), COALESCE(NEW.total_pages, GREATEST(COALESCE(NEW.pages_read, 0), 0)));

  v_ok := CASE
    WHEN NEW.step = 'video' THEN NEW.seconds_spent >= CASE WHEN v_dur > 0 THEN GREATEST(30, (v_dur * 0.8)::int) ELSE 30 END
    WHEN NEW.step = 'pdf' THEN NEW.seconds_spent >= 30 AND NEW.pages_read >= GREATEST(COALESCE(NEW.total_pages, 1), 1)
    ELSE NEW.seconds_spent >= 15
  END;

  IF v_ok THEN
    NEW.completed_at := COALESCE(v_prev_completed, NEW.completed_at, now());
  ELSE
    NEW.completed_at := v_prev_completed;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_lesson_step_progress_trg ON public.lesson_step_progress;
CREATE TRIGGER validate_lesson_step_progress_trg
BEFORE INSERT OR UPDATE ON public.lesson_step_progress
FOR EACH ROW EXECUTE FUNCTION public.validate_lesson_step_progress();
