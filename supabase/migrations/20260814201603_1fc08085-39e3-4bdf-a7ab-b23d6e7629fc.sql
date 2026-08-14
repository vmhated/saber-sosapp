
-- 1) Revoke EXECUTE from anon/public on SECURITY DEFINER functions that require a signed-in user
REVOKE ALL ON FUNCTION public.check_lesson_activity(uuid,integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_lesson_activities(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_module_questions(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid,jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.validate_lesson_progress() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_lesson_step_progress() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_lesson_activity(uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_lesson_activities(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_module_questions(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid,jsonb) TO authenticated;

-- 2) lesson_progress: no owner DELETE, restricted insert/update
DROP POLICY IF EXISTS "progress owner all" ON public.lesson_progress;

CREATE POLICY "progress owner read" ON public.lesson_progress
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "progress owner insert" ON public.lesson_progress
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND (completed_at IS NULL OR reached_end)
);

CREATE POLICY "progress owner update" ON public.lesson_progress
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid()
  AND (completed_at IS NULL OR reached_end)
);

CREATE POLICY "progress staff manage" ON public.lesson_progress
FOR ALL TO authenticated
USING (public.is_publisher())
WITH CHECK (public.is_publisher());

REVOKE DELETE ON public.lesson_progress FROM authenticated;

-- 3) lesson_step_progress: no owner DELETE, restricted insert/update
DROP POLICY IF EXISTS "own step progress" ON public.lesson_step_progress;

CREATE POLICY "step progress owner read" ON public.lesson_step_progress
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "step progress owner insert" ON public.lesson_step_progress
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND seconds_spent >= 0
  AND pages_read >= 0
);

CREATE POLICY "step progress owner update" ON public.lesson_step_progress
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid()
  AND seconds_spent >= 0
  AND pages_read >= 0
);

CREATE POLICY "step progress staff manage" ON public.lesson_step_progress
FOR ALL TO authenticated
USING (public.is_publisher())
WITH CHECK (public.is_publisher());

REVOKE DELETE ON public.lesson_step_progress FROM authenticated;

-- 4) profiles: block self-service edits of gamification fields
DROP POLICY IF EXISTS "profiles self update" ON public.profiles;

CREATE POLICY "profiles self update" ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        p.manager_id IS DISTINCT FROM profiles.manager_id
        OR p.xp IS DISTINCT FROM profiles.xp
        OR p.level IS DISTINCT FROM profiles.level
        OR p.current_streak IS DISTINCT FROM profiles.current_streak
        OR p.longest_streak IS DISTINCT FROM profiles.longest_streak
        OR p.last_activity_date IS DISTINCT FROM profiles.last_activity_date
      )
  )
);
