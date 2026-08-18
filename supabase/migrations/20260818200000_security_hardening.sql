-- Migration: 20260818200000_security_hardening.sql
-- Description: Hardening de Segurança (RLS de Convites, Storage Content Materials, Certificados e revogação de funções SECURITY DEFINER)

-- ============================================================================
-- 1. HARDENING DE ADMIN_INVITES (Remoção da política pública de SELECT)
-- ============================================================================
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view invite by token" ON public.admin_invites;
DROP POLICY IF EXISTS "Anyone can view their own invite by token" ON public.admin_invites;

-- A consulta pública de convite individual por token é feita exclusivamente via a RPC get_invite_by_token(_token)
-- Apenas administradores podem realizar SELECT/INSERT/UPDATE/DELETE na tabela direta:
DROP POLICY IF EXISTS "Admins can manage invites" ON public.admin_invites;
CREATE POLICY "Admins can manage invites"
  ON public.admin_invites FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.platform_user_roles
      WHERE user_id = auth.uid() AND role IN ('super_admin', 'editor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.platform_user_roles
      WHERE user_id = auth.uid() AND role IN ('super_admin', 'editor')
    )
  );

-- ============================================================================
-- 2. HARDENING DE STORAGE (content-materials e pdfs com is_content_staff())
-- ============================================================================
-- Garantir função helper is_content_staff()
CREATE OR REPLACE FUNCTION public.is_content_staff()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.platform_user_roles
    WHERE user_id = auth.uid() AND role IN ('super_admin', 'editor', 'moderator')
  );
$$;

DROP POLICY IF EXISTS "staff_insert_content_materials" ON storage.objects;
CREATE POLICY "staff_insert_content_materials" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id IN ('content-materials', 'pdfs') AND public.is_content_staff()
);

DROP POLICY IF EXISTS "staff_update_content_materials" ON storage.objects;
CREATE POLICY "staff_update_content_materials" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id IN ('content-materials', 'pdfs') AND public.is_content_staff()
)
WITH CHECK (
  bucket_id IN ('content-materials', 'pdfs') AND public.is_content_staff()
);

DROP POLICY IF EXISTS "staff_delete_content_materials" ON storage.objects;
CREATE POLICY "staff_delete_content_materials" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id IN ('content-materials', 'pdfs') AND public.is_content_staff()
);

-- ============================================================================
-- 3. HARDENING DE CERTIFICADOS (Remover política de INSERT direto por usuários)
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert own certificates" ON public.certificates;
DROP POLICY IF EXISTS "Authenticated users can insert certificates" ON public.certificates;

-- Apenas staff pode inserir/modificar diretamente na tabela de certificados.
-- Para alunos, a emissão é feita exclusivamente via a RPC SECURITY DEFINER issue_module_certificate(_module_id).
DROP POLICY IF EXISTS "Staff can insert certificates" ON public.certificates;
CREATE POLICY "Staff can insert certificates" ON public.certificates
FOR INSERT TO authenticated
WITH CHECK (public.is_content_staff());

DROP POLICY IF EXISTS "Staff can update certificates" ON public.certificates;
CREATE POLICY "Staff can update certificates" ON public.certificates
FOR UPDATE TO authenticated
USING (public.is_content_staff())
WITH CHECK (public.is_content_staff());

DROP POLICY IF EXISTS "Staff can delete certificates" ON public.certificates;
CREATE POLICY "Staff can delete certificates" ON public.certificates
FOR DELETE TO authenticated
USING (public.is_content_staff());

-- ============================================================================
-- 4. AJUSTE DE GRANTS EM FUNÇÕES SECURITY DEFINER (Linter 0028 & 0029)
-- ============================================================================
-- Triggers e funções privadas não devem ser chamáveis via API pública/anon
REVOKE EXECUTE ON FUNCTION public.process_admin_invite() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_admin_invite() TO service_role;

-- Manter permissões restritas e explícitas para RPCs públicas seguras
REVOKE EXECUTE ON FUNCTION public.get_invite_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invite_by_token(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.validate_certificate_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_certificate_code(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.issue_module_certificate(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_module_certificate(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, jsonb) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_lesson_activities(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lesson_activities(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.check_lesson_activity(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_lesson_activity(uuid, integer) TO authenticated;
