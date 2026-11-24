-- 1. Fix permissive RLS tautology on public.policies
DROP POLICY IF EXISTS "policies read" ON public.policies;

CREATE POLICY "policies staff read"
ON public.policies
FOR SELECT
TO authenticated
USING (
  public.has_any_role(
    auth.uid(),
    ARRAY['manager'::public.app_role, 'finance'::public.app_role, 'admin'::public.app_role]
  )
);

-- 2. Fix owner-unbound public SELECT policy on private storage bucket 'illustrations'
DROP POLICY IF EXISTS "Public read for illustrations" ON storage.objects;

CREATE POLICY "Owner read for illustrations"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'illustrations'
  AND owner_id = (SELECT auth.uid()::text)
);