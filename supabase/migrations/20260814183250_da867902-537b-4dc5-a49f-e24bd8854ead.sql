ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_activity_date DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0;

CREATE OR REPLACE FUNCTION public.update_user_streak()
RETURNS TRIGGER AS $body$
DECLARE
    today DATE := CURRENT_DATE;
    last_activity DATE;
BEGIN
    SELECT last_activity_date INTO last_activity FROM public.profiles WHERE id = NEW.user_id;
    
    IF last_activity IS NULL THEN
        UPDATE public.profiles 
        SET last_activity_date = today, current_streak = 1, longest_streak = GREATEST(longest_streak, 1)
        WHERE id = NEW.user_id;
    ELSIF last_activity = today THEN
        NULL;
    ELSIF last_activity = today - INTERVAL '1 day' THEN
        UPDATE public.profiles 
        SET last_activity_date = today, current_streak = current_streak + 1, longest_streak = GREATEST(longest_streak, current_streak + 1)
        WHERE id = NEW.user_id;
    ELSE
        UPDATE public.profiles 
        SET last_activity_date = today, current_streak = 1, longest_streak = GREATEST(longest_streak, 1)
        WHERE id = NEW.user_id;
    END IF;
    
    RETURN NEW;
END;
$body$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_lesson_progress_update_streak ON public.lesson_progress;
CREATE TRIGGER on_lesson_progress_update_streak
AFTER INSERT OR UPDATE ON public.lesson_progress
FOR EACH ROW EXECUTE FUNCTION public.update_user_streak();

GRANT SELECT, UPDATE ON public.profiles TO authenticated;