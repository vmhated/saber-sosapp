-- Create RLS policies for the illustrations bucket
CREATE POLICY "Public read for illustrations"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'illustrations');

CREATE POLICY "Admin CRUD for illustrations"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'illustrations' AND 
  public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  bucket_id = 'illustrations' AND 
  public.has_role(auth.uid(), 'admin')
);
