-- Create public 'avatars' storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 1. Public read policy for avatars (so certificates and user avatars load easily without signed url overhead)
DROP POLICY IF EXISTS "public_read_avatars" ON storage.objects;
CREATE POLICY "public_read_avatars" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'avatars');

-- 2. Authenticated users can insert their own avatar in their own folder (auth.uid())
DROP POLICY IF EXISTS "authenticated_insert_avatar" ON storage.objects;
CREATE POLICY "authenticated_insert_avatar" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Authenticated users can update their own avatar
DROP POLICY IF EXISTS "authenticated_update_avatar" ON storage.objects;
CREATE POLICY "authenticated_update_avatar" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Authenticated users can delete their own avatar
DROP POLICY IF EXISTS "authenticated_delete_avatar" ON storage.objects;
CREATE POLICY "authenticated_delete_avatar" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);
