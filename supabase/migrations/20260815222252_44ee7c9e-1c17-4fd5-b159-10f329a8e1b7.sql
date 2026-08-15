ALTER FUNCTION public.duplicate_module(uuid, text, uuid) SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.duplicate_module(uuid, text, uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.duplicate_module(uuid, text, uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_invite_by_token(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_invite_by_token(text) TO authenticated;

DROP POLICY IF EXISTS "Anyone can read lesson illustrations" ON public.lesson_illustrations;
CREATE POLICY "Published lesson illustrations are readable"
ON public.lesson_illustrations FOR SELECT
USING (
  public.is_content_staff()
  OR EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = lesson_illustrations.lesson_id
      AND l.status = 'published'
  )
);

DROP POLICY IF EXISTS "Students can view active lesson_sections" ON public.lesson_sections;
CREATE POLICY "Students can view active sections of published lessons"
ON public.lesson_sections FOR SELECT TO authenticated
USING (
  is_active = true
  AND EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.id = lesson_sections.lesson_id
      AND l.status = 'published'
  )
);

DROP POLICY IF EXISTS "Students can view published lesson_subtopics" ON public.lesson_subtopics;
CREATE POLICY "Students can view published subtopics of published lessons"
ON public.lesson_subtopics FOR SELECT TO authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.lesson_sections s
    JOIN public.lessons l ON l.id = s.lesson_id
    WHERE s.id = lesson_subtopics.section_id
      AND s.is_active = true
      AND l.status = 'published'
  )
);