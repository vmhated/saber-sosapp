DROP POLICY IF EXISTS "Admins have full access to lesson_sections" ON public.lesson_sections;
DROP POLICY IF EXISTS "Admins have full access to lesson_subtopics" ON public.lesson_subtopics;

CREATE POLICY "lesson_sections staff manage" ON public.lesson_sections
  FOR ALL TO authenticated
  USING (public.is_content_staff())
  WITH CHECK (public.is_content_staff());

CREATE POLICY "lesson_subtopics staff manage" ON public.lesson_subtopics
  FOR ALL TO authenticated
  USING (public.is_content_staff())
  WITH CHECK (public.is_content_staff());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_sections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_subtopics TO authenticated;
GRANT ALL ON public.lesson_sections TO service_role;
GRANT ALL ON public.lesson_subtopics TO service_role;