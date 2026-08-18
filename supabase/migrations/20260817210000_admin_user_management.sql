-- 1. Create user_status enum if not exists
DO $$ BEGIN
  CREATE TYPE public.user_status AS ENUM ('active', 'inactive', 'suspended', 'banned');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Add administrative status and protected flags to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status public.user_status NOT NULL DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspended_until timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ban_reason text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_protected boolean NOT NULL DEFAULT false;

-- 3. Create admin_audit_logs table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  previous_value jsonb,
  new_value jsonb,
  reason text,
  ip_address text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "super admin audit logs read" ON public.admin_audit_logs;
CREATE POLICY "super admin audit logs read" ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

DROP POLICY IF EXISTS "super admin audit logs insert" ON public.admin_audit_logs;
CREATE POLICY "super admin audit logs insert" ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]) AND actor_id = auth.uid());

-- 4. Create admin_notifications table (Broadcast records)
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_filter jsonb NOT NULL DEFAULT '{}'::jsonb,
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'announcement',
  sent_count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.admin_notifications TO authenticated;
GRANT ALL ON public.admin_notifications TO service_role;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "super admin notifications read" ON public.admin_notifications;
CREATE POLICY "super admin notifications read" ON public.admin_notifications
  FOR SELECT TO authenticated
  USING (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

DROP POLICY IF EXISTS "super admin notifications insert" ON public.admin_notifications;
CREATE POLICY "super admin notifications insert" ON public.admin_notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]) AND sender_id = auth.uid());

-- 5. Create user_notifications table (Per-user Inbox)
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_id uuid REFERENCES public.admin_notifications(id) ON DELETE SET NULL,
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'announcement',
  read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.user_notifications TO authenticated;
GRANT ALL ON public.user_notifications TO service_role;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user notifications owner read" ON public.user_notifications;
CREATE POLICY "user notifications owner read" ON public.user_notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

DROP POLICY IF EXISTS "user notifications owner update" ON public.user_notifications;
CREATE POLICY "user notifications owner update" ON public.user_notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "super admin insert user notifications" ON public.user_notifications;
CREATE POLICY "super admin insert user notifications" ON public.user_notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

-- 6. Trigger to protect the root Super Admin account against demotion, ban, or status mutation
CREATE OR REPLACE FUNCTION public.check_protected_account_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.is_protected = true THEN
    IF NEW.status IS DISTINCT FROM 'active' OR NEW.is_protected IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'A conta principal protegida do sistema não pode ser alterada, suspensa ou banida.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_protected_account_guard ON public.profiles;
CREATE TRIGGER tr_protected_account_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.check_protected_account_guard();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.admin_audit_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.admin_audit_logs (target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON public.user_notifications (user_id, read, created_at DESC);
