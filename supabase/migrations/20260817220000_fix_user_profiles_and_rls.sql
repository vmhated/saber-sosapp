-- Fix User Profiles RLS, Trigger on Auth Signup, and Backfill Existing Users

-- 1. Enable RLS and create SELECT policy for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles read policy" ON public.profiles;
CREATE POLICY "profiles read policy" ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_platform_role(auth.uid(), ARRAY['super_admin','editor','moderator']::public.platform_role[])
  );

DROP POLICY IF EXISTS "profiles self update" ON public.profiles;
CREATE POLICY "profiles self update" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]))
  WITH CHECK (id = auth.uid() OR public.has_platform_role(auth.uid(), ARRAY['super_admin']::public.platform_role[]));

-- 2. Trigger function to auto-create profile on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, reference_city, status, is_protected)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'reference_city', 'Graça'),
    'active'::public.user_status,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- 3. Backfill profiles for any auth.users missing a profile row
INSERT INTO public.profiles (id, full_name, avatar_url, reference_city, status, is_protected)
SELECT 
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)),
  u.raw_user_meta_data->>'avatar_url',
  'Graça',
  'active'::public.user_status,
  false
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 4. Backfill platform_user_roles for any auth.users missing a role
INSERT INTO public.platform_user_roles (user_id, role)
SELECT u.id, 'student'::public.platform_role
FROM auth.users u
LEFT JOIN public.platform_user_roles r ON r.user_id = u.id
WHERE r.user_id IS NULL
ON CONFLICT (user_id, role) DO NOTHING;
