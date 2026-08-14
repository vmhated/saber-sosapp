
-- 1) Prevent expense owners from tampering with decision/approval fields
CREATE OR REPLACE FUNCTION public.guard_expense_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _is_staff boolean;
BEGIN
  IF _uid IS NULL THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  _is_staff := public.has_any_role(_uid, ARRAY['manager','finance','admin']::app_role[]);

  IF TG_OP = 'UPDATE' THEN
    IF OLD.user_id = _uid THEN
      IF NEW.status IS DISTINCT FROM OLD.status
         AND NEW.status NOT IN ('draft'::expense_status, 'submitted'::expense_status) THEN
        RAISE EXCEPTION 'Forbidden: cannot set own expense status to %', NEW.status
          USING ERRCODE = '42501';
      END IF;
      IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Forbidden: cannot change expense owner'
          USING ERRCODE = '42501';
      END IF;
      -- Owners may never touch decision / reimbursement / policy fields
      IF NEW.decided_by IS DISTINCT FROM OLD.decided_by
         OR NEW.decided_at IS DISTINCT FROM OLD.decided_at
         OR NEW.decision_notes IS DISTINCT FROM OLD.decision_notes
         OR NEW.reimbursed_at IS DISTINCT FROM OLD.reimbursed_at
         OR NEW.policy_flags IS DISTINCT FROM OLD.policy_flags THEN
        RAISE EXCEPTION 'Forbidden: cannot modify approval fields on your own expense'
          USING ERRCODE = '42501';
      END IF;
    ELSE
      IF NOT _is_staff THEN
        RAISE EXCEPTION 'Forbidden: only staff can modify others'' expenses'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.user_id = _uid THEN
      IF OLD.status NOT IN ('draft'::expense_status, 'rejected'::expense_status) THEN
        RAISE EXCEPTION 'Forbidden: cannot delete expense in status %', OLD.status
          USING ERRCODE = '42501';
      END IF;
    ELSIF NOT _is_staff THEN
      RAISE EXCEPTION 'Forbidden: cannot delete others'' expenses'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

-- 2) Certificates: allow super admins to correct/revoke; owners stay read-only
DROP POLICY IF EXISTS "certificates admin update" ON public.certificates;
CREATE POLICY "certificates admin update"
ON public.certificates FOR UPDATE TO authenticated
USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]))
WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]));

DROP POLICY IF EXISTS "certificates admin delete" ON public.certificates;
CREATE POLICY "certificates admin delete"
ON public.certificates FOR DELETE TO authenticated
USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]));

-- 3) Quiz attempts: only super admins may correct/remove attempts
DROP POLICY IF EXISTS "attempts admin update" ON public.quiz_attempts;
CREATE POLICY "attempts admin update"
ON public.quiz_attempts FOR UPDATE TO authenticated
USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]))
WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]));

DROP POLICY IF EXISTS "attempts admin delete" ON public.quiz_attempts;
CREATE POLICY "attempts admin delete"
ON public.quiz_attempts FOR DELETE TO authenticated
USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::platform_role[]));

-- 4) Lock down direct execution of SECURITY DEFINER functions
-- Trigger + privileged helpers: no direct API execution at all
REVOKE EXECUTE ON FUNCTION public.guard_expense_status_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_receipt_jobs_owner_update() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_report_status_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_platform_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_app_setting(text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_app_setting(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_audit(text, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.apply_policy_violations(uuid, jsonb) FROM PUBLIC, anon, authenticated;

-- Role predicates are needed inside RLS policies for signed-in users only
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_any_role(uuid, app_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_platform_role(uuid, platform_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.manages(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_publisher() FROM PUBLIC, anon;
-- is_content_staff() is referenced by an anon-visible policy on tips, keep anon execute
REVOKE EXECUTE ON FUNCTION public.is_content_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_content_staff() TO anon, authenticated;
