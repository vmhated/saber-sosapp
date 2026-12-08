UPDATE public.lessons SET required_steps = '["video","interaction"]'::jsonb, kind = 'video';
ALTER TABLE public.lessons ALTER COLUMN required_steps SET DEFAULT '["video","interaction"]'::jsonb;
COMMENT ON COLUMN public.lessons.content_md IS 'DEPRECATED: lesson text content is no longer used';
COMMENT ON COLUMN public.lessons.pdf_url IS 'DEPRECATED: lesson PDF material is no longer used';
COMMENT ON TABLE public.lesson_situations IS 'DEPRECATED: Situações step retired; rows preserved';
COMMENT ON TABLE public.lesson_sections IS 'DEPRECATED: Conteúdo step retired; rows preserved';
COMMENT ON TABLE public.lesson_subtopics IS 'DEPRECATED: Conteúdo step retired; rows preserved';

CREATE OR REPLACE FUNCTION public.check_certificate_eligibility(p_user_id uuid, p_module_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_status jsonb;
  v_missing jsonb := '[]'::jsonb;
  v_eligible boolean := true;
BEGIN
  v_status := public.calculate_module_completion_status(p_user_id, p_module_id);
  IF NOT (v_status->>'is_all_lessons_completed')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array(format('Aulas pendentes (%s de %s concluídas)', v_status->>'completed_lessons', v_status->>'total_lessons'));
  END IF;
  IF NOT (v_status->>'has_quiz_attempt')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array('Simulado final do módulo ainda não foi realizado');
  ELSIF NOT (v_status->>'is_quiz_passed')::boolean THEN
    v_eligible := false;
    v_missing := v_missing || jsonb_build_array(format('Aproveitamento no simulado (%s%%) é inferior à nota mínima necessária (%s%%)', v_status->>'quiz_score', v_status->>'min_required_score'));
  END IF;
  RETURN jsonb_build_object('eligible', v_eligible, 'module_id', p_module_id, 'missing_requirements', v_missing, 'status_details', v_status);
END;
$function$;

CREATE OR REPLACE FUNCTION public.duplicate_module(_module_id uuid, _new_title text, _user_id uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE new_module_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501'; END IF;
  IF NOT public.is_content_staff() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  INSERT INTO public.modules (title, slug, summary, description, icon, order_index, status, estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites)
  SELECT _new_title, slug || '-copy-' || floor(random()*1000), summary, description, icon, order_index, 'draft', estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites
  FROM public.modules WHERE id = _module_id RETURNING id INTO new_module_id;
  INSERT INTO public.lessons (module_id, title, slug, description, kind, video_url, video_duration_seconds, cover_url, order_index, status, objective, is_required, availability, required_steps)
  SELECT new_module_id, title, slug || '-copy-' || floor(random()*1000), description, 'video', video_url, video_duration_seconds, cover_url, order_index, 'draft', objective, is_required, availability, '["video","interaction"]'::jsonb
  FROM public.lessons WHERE module_id = _module_id;
  RETURN new_module_id;
END;
$function$;