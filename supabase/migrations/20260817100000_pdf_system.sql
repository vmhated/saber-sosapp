-- 1. Expand lessons table with PDF settings columns
ALTER TABLE public.lessons
ADD COLUMN IF NOT EXISTS pdf_download_allowed boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS pdf_last_page_min_seconds integer DEFAULT 30;

-- 2. Create the private 'pdfs' storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('pdfs', 'pdfs', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Set up RLS policies on storage.objects for the pdfs bucket
DROP POLICY IF EXISTS "authenticated_select_pdfs" ON storage.objects;
CREATE POLICY "authenticated_select_pdfs" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'pdfs');

DROP POLICY IF EXISTS "admin_manage_pdfs" ON storage.objects;
CREATE POLICY "admin_manage_pdfs" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'pdfs' AND public.is_content_staff())
WITH CHECK (bucket_id = 'pdfs' AND public.is_content_staff());

-- 4. Update validate_lesson_step_progress to enforce pdf_last_page_min_seconds and payload checks
CREATE OR REPLACE FUNCTION public.validate_lesson_step_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_dur int; v_pdf_pages int; v_prev int := 0; v_prev_pages int := 0;
  v_prev_completed timestamptz; v_ok boolean;
  v_pdf_last_page_min_seconds int := 30;
  v_prev_last_page_time int := 0;
  v_new_last_page_time int := 0;
  v_elapsed_seconds int := 0;
  v_prev_payload jsonb := '{}'::jsonb;
BEGIN
  IF is_publisher() THEN RETURN NEW; END IF;
  NEW.user_id := auth.uid();

  SELECT COALESCE(l.video_duration_seconds, 0), COALESCE(l.pdf_pages, 0), COALESCE(l.pdf_last_page_min_seconds, 30)
  INTO v_dur, v_pdf_pages, v_pdf_last_page_min_seconds
  FROM public.lessons l WHERE l.id = NEW.lesson_id;

  IF TG_OP = 'UPDATE' THEN
    v_prev := COALESCE(OLD.seconds_spent, 0);
    v_prev_pages := COALESCE(OLD.pages_read, 0);
    v_prev_completed := OLD.completed_at;
    v_prev_payload := COALESCE(OLD.payload, '{}'::jsonb);
    v_prev_last_page_time := COALESCE((OLD.payload->>'last_page_time_spent')::int, 0);
  END IF;

  -- Enforce seconds_spent growth limit
  NEW.seconds_spent := LEAST(GREATEST(COALESCE(NEW.seconds_spent, 0), v_prev), v_prev + 3600);
  v_elapsed_seconds := NEW.seconds_spent - v_prev;

  NEW.total_pages := COALESCE(NULLIF(v_pdf_pages, 0), NEW.total_pages);
  NEW.pages_read := LEAST(GREATEST(COALESCE(NEW.pages_read, 0), v_prev_pages), COALESCE(NEW.total_pages, GREATEST(COALESCE(NEW.pages_read, 0), 0)));

  -- Enforce last_page_time_spent updates securely
  IF NEW.step = 'pdf' THEN
    v_new_last_page_time := COALESCE((NEW.payload->>'last_page_time_spent')::int, 0);
    -- Cap the growth of last_page_time_spent to be at most the actual seconds elapsed
    v_new_last_page_time := LEAST(v_new_last_page_time, v_prev_last_page_time + v_elapsed_seconds);
    NEW.payload := jsonb_set(NEW.payload, '{last_page_time_spent}', to_jsonb(v_new_last_page_time));
  END IF;

  v_ok := CASE
    WHEN NEW.step = 'video' THEN NEW.seconds_spent >= CASE WHEN v_dur > 0 THEN GREATEST(30, (v_dur * 0.8)::int) ELSE 30 END
    WHEN NEW.step = 'pdf' THEN 
      NEW.seconds_spent >= v_pdf_last_page_min_seconds AND 
      NEW.pages_read >= GREATEST(COALESCE(NEW.total_pages, 1), 1) AND
      COALESCE((NEW.payload->>'last_page_time_spent')::int, 0) >= v_pdf_last_page_min_seconds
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
