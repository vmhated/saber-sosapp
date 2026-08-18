-- Migration: Fix Admin User Management Sync, Email Column, and Search Indexes

-- 1. Add email column to profiles if not exists
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- 2. Create performance indexes for admin user listing and filtering
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (status);
CREATE INDEX IF NOT EXISTS idx_profiles_reference_city ON public.profiles (reference_city);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles (created_at DESC);

-- 3. Update handle_new_user_profile trigger to include email
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, reference_city, status, is_protected)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'reference_city', 'Graça'),
    'active'::public.user_status,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    updated_at = now();
  RETURN NEW;
END;
$$;

-- Ensure trigger is attached
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- 4. Backfill profiles for any auth.users missing in profiles
INSERT INTO public.profiles (id, email, full_name, avatar_url, reference_city, status, is_protected)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
  u.raw_user_meta_data->>'avatar_url',
  'Graça',
  'active'::public.user_status,
  false
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 5. Backfill email on existing profiles if missing
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email <> u.email);

-- 6. Backfill platform_user_roles for any auth.users missing a role
INSERT INTO public.platform_user_roles (user_id, role)
SELECT u.id, 'student'::public.platform_role
FROM auth.users u
LEFT JOIN public.platform_user_roles r ON r.user_id = u.id
WHERE r.user_id IS NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- 7. Ensure SELECT RLS policy on profiles permits super_admin and editor (Admin) full read access
DROP POLICY IF EXISTS "profiles read policy" ON public.profiles;
CREATE POLICY "profiles read policy" ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_platform_role(auth.uid(), ARRAY['super_admin','editor','moderator']::public.platform_role[])
  );
