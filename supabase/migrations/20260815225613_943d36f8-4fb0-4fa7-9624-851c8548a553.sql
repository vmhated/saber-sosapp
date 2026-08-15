CREATE OR REPLACE FUNCTION public.duplicate_module(_module_id uuid, _new_title text, _user_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    new_module_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_content_staff() THEN
        RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.modules (title, slug, summary, description, icon, order_index, status, estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites)
    SELECT _new_title, slug || '-copy-' || floor(random()*1000), summary, description, icon, order_index, 'draft', estimated_minutes, objectives, level, category, cover_url, intro_text, additional_info, prerequisites
    FROM public.modules WHERE id = _module_id
    RETURNING id INTO new_module_id;

    INSERT INTO public.lessons (module_id, title, slug, description, kind, content_md, video_url, video_duration_seconds, pdf_url, cover_url, materials, order_index, status, objective, is_required, availability)
    SELECT new_module_id, title, slug || '-copy-' || floor(random()*1000), description, kind, content_md, video_url, video_duration_seconds, pdf_url, cover_url, materials, order_index, 'draft', objective, is_required, availability
    FROM public.lessons WHERE module_id = _module_id;

    RETURN new_module_id;
END;
$function$;