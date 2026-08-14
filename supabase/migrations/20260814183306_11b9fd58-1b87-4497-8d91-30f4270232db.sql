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
$body$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.update_user_streak() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_user_streak() FROM anon;
REVOKE EXECUTE ON FUNCTION public.update_user_streak() FROM authenticated;