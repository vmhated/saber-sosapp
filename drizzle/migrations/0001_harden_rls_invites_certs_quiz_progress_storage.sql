-- 1. Restrict admin_invites management to super_admin only
DROP POLICY IF EXISTS "Admins can manage invites" ON public.admin_invites;
CREATE POLICY "Super admins can manage invites"
ON public.admin_invites
FOR ALL
TO authenticated
USING (public.has_platform_role(auth.uid(), ARRAY['super_admin'::public.platform_role]))
WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin'::public.platform_role]));

-- Harden process_admin_invite() so it only honors invites created by a super_admin
CREATE OR REPLACE FUNCTION public.process_admin_invite()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
DECLARE
    v_invite public.admin_invites%ROWTYPE;
BEGIN
    SELECT ai.* INTO v_invite
    FROM public.admin_invites ai
    WHERE ai.email = NEW.email
      AND ai.status = 'pending'
      AND ai.expires_at > now()
      AND EXISTS (
        SELECT 1
        FROM public.platform_user_roles pur
        WHERE pur.user_id = ai.invited_by
          AND pur.role = 'super_admin'::public.platform_role
      )
    LIMIT 1;

    IF FOUND THEN
        INSERT INTO public.platform_user_roles (user_id, role)
        VALUES (NEW.id, v_invite.role)
        ON CONFLICT (user_id, role) DO NOTHING;

        UPDATE public.admin_invites
        SET status = 'accepted'
        WHERE id = v_invite.id;
    END IF;

    RETURN NEW;
END;
$function$;

-- 2. Remove direct staff INSERT/UPDATE/DELETE policies on certificates
-- Certificates must only be issued via SECURITY DEFINER eligibility RPCs; super_admin retains update/delete via existing policies
DROP POLICY IF EXISTS "Staff can insert certificates" ON public.certificates;
DROP POLICY IF EXISTS "Staff can update certificates" ON public.certificates;
DROP POLICY IF EXISTS "Staff can delete certificates" ON public.certificates;
DROP POLICY IF EXISTS "Admins can update certificates" ON public.certificates;

-- 3. Prevent unpublished quiz answer disclosure in submit_quiz_attempt
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(_module_id uuid, _answers jsonb)
RETURNS public.quiz_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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

  IF NOT EXISTS (
    SELECT 1
    FROM public.modules m
    WHERE m.id = _module_id
      AND (m.status = 'published' OR public.is_content_staff())
  ) THEN
    RAISE EXCEPTION 'module is not published';
  END IF;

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
$function$;

REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated;

-- 4. Enforce server-derived wall-clock elapsed time and page progression in validate_lesson_step_progress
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
    -- A newly started step cannot credit unearned study time or complete immediately
    NEW.seconds_spent := LEAST(GREATEST(COALESCE(NEW.seconds_spent, 0), 0), 5);
    NEW.pages_read := LEAST(GREATEST(COALESCE(NEW.pages_read, 0), 0), 1);
    NEW.completed_at := NULL;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;

  -- UPDATE: derive maximum credit from server wall-clock time since last update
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

-- 5. Restrict categories read policy to authorized staff roles instead of USING (true)
DROP POLICY IF EXISTS "categories read" ON public.categories;
CREATE POLICY "categories staff read"
ON public.categories
FOR SELECT
TO authenticated
USING (public.has_any_role(auth.uid(), ARRAY['manager'::public.app_role, 'finance'::public.app_role, 'admin'::public.app_role]));

-- 6. Replace broad public listing policies on storage.objects with owner-scoped SELECT rules
DROP POLICY IF EXISTS "public_read_avatars" ON storage.objects;
CREATE POLICY "owner_read_avatars"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND owner_id = (SELECT auth.uid()::text)
);

DROP POLICY IF EXISTS "published_lessons_read_materials_and_pdfs" ON storage.objects;
CREATE POLICY "owner_read_materials_and_pdfs"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = ANY (ARRAY['content-materials'::text, 'pdfs'::text])
  AND owner_id = (SELECT auth.uid()::text)
);