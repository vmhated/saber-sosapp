-- Migration: 20260818170000_content_materials_storage.sql
-- Description: Criação e configuração de permissões dos buckets 'content-materials' e 'pdfs' no Supabase Storage

-- 1. Criar ou atualizar os buckets no Supabase Storage como públicos
INSERT INTO storage.buckets (id, name, public)
VALUES ('content-materials', 'content-materials', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('pdfs', 'pdfs', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Política de Leitura Pública para materiais de aula e PDFs
DROP POLICY IF EXISTS "public_read_content_materials" ON storage.objects;
CREATE POLICY "public_read_content_materials" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id IN ('content-materials', 'pdfs'));

-- 3. Política de Upload (INSERT) para usuários autenticados (Equipe e Administradores)
DROP POLICY IF EXISTS "staff_insert_content_materials" ON storage.objects;
CREATE POLICY "staff_insert_content_materials" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id IN ('content-materials', 'pdfs'));

-- 4. Política de Edição (UPDATE)
DROP POLICY IF EXISTS "staff_update_content_materials" ON storage.objects;
CREATE POLICY "staff_update_content_materials" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id IN ('content-materials', 'pdfs'))
WITH CHECK (bucket_id IN ('content-materials', 'pdfs'));

-- 5. Política de Remoção (DELETE)
DROP POLICY IF EXISTS "staff_delete_content_materials" ON storage.objects;
CREATE POLICY "staff_delete_content_materials" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id IN ('content-materials', 'pdfs'));
