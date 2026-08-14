
DROP VIEW IF EXISTS public.lesson_activities_public;
DROP VIEW IF EXISTS public.questions_student;

CREATE OR REPLACE FUNCTION public.get_lesson_activities(_lesson_id uuid)
RETURNS TABLE (id uuid, lesson_id uuid, prompt text, context text, options jsonb, order_index integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id, a.lesson_id, a.prompt, a.context, a.options, a.order_index
  FROM public.lesson_activities a
  JOIN public.lessons l ON l.id = a.lesson_id
  JOIN public.modules m ON m.id = l.module_id
  WHERE a.lesson_id = _lesson_id AND l.status = 'published' AND m.status = 'published'
  ORDER BY a.order_index
$$;
REVOKE ALL ON FUNCTION public.get_lesson_activities(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lesson_activities(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_module_questions(_module_id uuid)
RETURNS TABLE (id uuid, module_id uuid, prompt text, options jsonb, context text, category text, difficulty text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT q.id, q.module_id, q.prompt, q.options, q.context, q.category, q.difficulty
  FROM public.questions q
  WHERE q.module_id = _module_id AND q.active
  ORDER BY q.created_at
$$;
REVOKE ALL ON FUNCTION public.get_module_questions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_module_questions(uuid) TO authenticated;
