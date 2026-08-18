-- Migration: 20260818180000_fix_admin_invites_rls.sql
-- Description: Correção das Políticas RLS da tabela 'admin_invites' utilizando a tabela 'platform_user_roles'

ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas
DROP POLICY IF EXISTS "Super admins can manage invites" ON public.admin_invites;
DROP POLICY IF EXISTS "Anyone can view their own invite by token" ON public.admin_invites;
DROP POLICY IF EXISTS "Admins can manage invites" ON public.admin_invites;
DROP POLICY IF EXISTS "Anyone can view invite by token" ON public.admin_invites;

-- 1. Permissão completa para Administradores (super_admin e editor) gerenciarem convites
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

-- 2. Permissão de leitura por token público para o cadastro (signup com convite)
CREATE POLICY "Anyone can view invite by token"
  ON public.admin_invites FOR SELECT
  TO anon, authenticated
  USING (token IS NOT NULL AND status = 'pending');
