-- Migration: 20260818230000_storage_and_security_definer_hardening.sql
-- Description: Hardening de RLS para Storage (illustrations, content-materials, pdfs vinculados a aulas publicadas) e Revogação de Grants em Funções SECURITY DEFINER (Linter 0028 & 0029)

-- ============================================================================
-- 1. HARDENING DE STORAGE: BUCKET 'illustrations'
-- ============================================================================
DROP POLICY IF EXISTS "Public read for illustrations" ON storage.objects;
DROP POLICY IF EXISTS "illustrations_public_read" ON storage.objects;

-- Apenas ilustrações vinculadas a aulas 'published' podem ser lidas publicamente
CREATE POLICY "Public read for illustrations" ON storage.objects
FOR SELECT TO public
USING (
  bucket_id = 'illustrations' AND (
    public.is_content_staff() OR
    EXISTS (
      SELECT 1
      FROM public.lesson_illustrations li
      JOIN public.lessons l ON l.id = li.lesson_id
      WHERE (
        li.image_url LIKE '%' || storage.objects.name OR
        storage.objects.name LIKE '%' || li.id::text || '%'
      )
      AND l.status = 'published'
    )
  )
);

-- ============================================================================
-- 2. HARDENING DE STORAGE: BUCKETS 'content-materials' e 'pdfs'
-- ============================================================================
DROP POLICY IF EXISTS "public_read_content_materials" ON storage.objects;
DROP POLICY IF EXISTS "authenticated_select_pdfs" ON storage.objects;
DROP POLICY IF EXISTS "published_lessons_read_materials_and_pdfs" ON storage.objects;

-- Apenas materiais/PDFs vinculados a aulas 'published' podem ser lidos (ou pela staff)
CREATE POLICY "published_lessons_read_materials_and_pdfs" ON storage.objects
FOR SELECT TO anon, authenticated
USING (
  bucket_id IN ('content-materials', 'pdfs') AND (
    public.is_content_staff() OR
    EXISTS (
      SELECT 1
      FROM public.lessons l
      WHERE (
        l.pdf_url LIKE '%' || storage.objects.name OR
        (l.materials IS NOT NULL AND l.materials::text LIKE '%' || storage.objects.name || '%')
      )
      AND l.status = 'published'
    )
  )
);

-- ============================================================================
-- 3. REVOGAÇÃO DE EXECUTE EM FUNÇÕES SECURITY DEFINER INTERNAS / TRIGGERS (Linter 0028 & 0029)
-- ============================================================================

-- Triggers de validação de progresso (Não devem ser chamáveis diretamente via API REST)
REVOKE ALL ON FUNCTION public.validate_lesson_progress() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_lesson_progress() TO service_role;

REVOKE ALL ON FUNCTION public.validate_lesson_step_progress() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_lesson_step_progress() TO service_role;

-- Funções internas de cálculo e elegibilidade de certificados
REVOKE ALL ON FUNCTION public.calculate_module_completion_status(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_module_completion_status(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.check_certificate_eligibility(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_certificate_eligibility(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.check_final_certificate_eligibility(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_final_certificate_eligibility(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.generate_unique_certificate_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_unique_certificate_code(text, text) TO service_role;

-- Função administrativa de revogação de certificado (apenas super_admin / staff via service_role)
REVOKE ALL ON FUNCTION public.revoke_certificate(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_certificate(uuid, text) TO service_role;

-- Procedimento de grant em lote para testes/admin
REVOKE ALL ON FUNCTION public.grant_all_certificates_to_user(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_all_certificates_to_user(text) TO service_role;

-- Triggers de sincronização de novos usuários e convites
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'process_admin_invite') THEN
    REVOKE ALL ON FUNCTION public.process_admin_invite() FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.process_admin_invite() TO service_role;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'on_auth_user_created_sync') THEN
    REVOKE ALL ON FUNCTION public.on_auth_user_created_sync() FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.on_auth_user_created_sync() TO service_role;
  END IF;
END $$;

-- ============================================================================
-- 4. RPCs PÚBLICAS E AUTENTICADAS COM GRANTS ESTRITOS E EXPLÍCITOS
-- ============================================================================

-- RPCs Públicas (validação externa sem necessidade de login)
REVOKE ALL ON FUNCTION public.validate_certificate_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_certificate_code(text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_invite_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invite_by_token(text) TO anon, authenticated, service_role;

-- RPCs restritas a usuários autenticados (Alunos e Staff)
REVOKE ALL ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.issue_final_certificate() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.issue_final_certificate() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_lesson_activities(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_lesson_activities(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.check_lesson_activity(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_lesson_activity(uuid, integer) TO authenticated, service_role;
