CREATE OR REPLACE FUNCTION public.process_admin_invite()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'auth'
AS $function$
DECLARE v_invite public.admin_invites%ROWTYPE;
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.email_confirmed_at IS NOT NULL THEN RETURN NEW; END IF;
  SELECT ai.* INTO v_invite FROM public.admin_invites ai
  WHERE lower(ai.email) = lower(NEW.email) AND ai.status = 'pending' AND ai.expires_at > now()
    AND EXISTS (SELECT 1 FROM public.platform_user_roles pur WHERE pur.user_id = ai.invited_by AND pur.role = 'super_admin'::public.platform_role)
  LIMIT 1;
  IF FOUND THEN
    INSERT INTO public.platform_user_roles (user_id, role) VALUES (NEW.id, v_invite.role) ON CONFLICT (user_id, role) DO NOTHING;
    UPDATE public.admin_invites SET status = 'accepted' WHERE id = v_invite.id;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created_process_invite ON auth.users;
CREATE TRIGGER on_auth_user_created_process_invite AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.process_admin_invite();

CREATE OR REPLACE FUNCTION public.get_module_questions(_module_id uuid)
 RETURNS TABLE(id uuid, module_id uuid, prompt text, options jsonb, context text, category text, difficulty text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT q.id, q.module_id, q.prompt, q.options, q.context, q.category, q.difficulty
  FROM public.questions q JOIN public.modules m ON m.id = q.module_id
  WHERE q.module_id = _module_id AND q.active
    AND (m.status = 'published'::public.content_status OR public.is_content_staff())
  ORDER BY q.created_at
$function$;