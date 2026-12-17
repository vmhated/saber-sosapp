-- Migration: 20261217000100_tester_mode.sql
-- Description: Modo de teste do cargo Testador: ajustes de XP e conquistas do próprio perfil e
-- certificados de demonstração (status 'demo'), que a validação pública nunca dá como válidos.

-- =========================================================
-- 1. AJUSTES DO TESTADOR
-- =========================================================
CREATE TABLE IF NOT EXISTS public.tester_overrides (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  achievement_keys text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tester_overrides ENABLE ROW LEVEL SECURITY;

-- Só o dono, e só enquanto tiver o cargo Testador.
DROP POLICY IF EXISTS "tester manages own overrides" ON public.tester_overrides;
CREATE POLICY "tester manages own overrides" ON public.tester_overrides
FOR ALL TO authenticated
USING (
  user_id = auth.uid()
  AND public.has_platform_role(auth.uid(), ARRAY['tester']::public.platform_role[])
)
WITH CHECK (
  user_id = auth.uid()
  AND public.has_platform_role(auth.uid(), ARRAY['tester']::public.platform_role[])
);

REVOKE ALL ON public.tester_overrides FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tester_overrides TO authenticated;
GRANT ALL ON public.tester_overrides TO service_role;

-- =========================================================
-- 2. CERTIFICADOS DE DEMONSTRAÇÃO
-- =========================================================
-- Substitui todos os certificados 'demo' do Testador logado pelos marcados.
-- Nunca cria 'active' e nunca duplica um módulo (ou a final) em que já exista certificado.
CREATE OR REPLACE FUNCTION public.tester_set_demo_certificates(
  p_module_ids uuid[],
  p_include_final boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_profile record;
  v_module record;
  v_created integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;
  IF NOT public.has_platform_role(v_user_id, ARRAY['tester']::public.platform_role[]) THEN
    RAISE EXCEPTION 'Apenas o cargo Testador pode criar certificados de demonstração.';
  END IF;

  DELETE FROM public.certificates WHERE user_id = v_user_id AND status = 'demo';

  SELECT full_name, avatar_url INTO v_profile FROM public.profiles WHERE id = v_user_id;

  FOR v_module IN
    SELECT m.id, m.title, m.slug
    FROM public.modules m
    WHERE m.id = ANY(COALESCE(p_module_ids, ARRAY[]::uuid[]))
      AND NOT EXISTS (
        SELECT 1 FROM public.certificates c
        WHERE c.user_id = v_user_id AND c.module_id = m.id AND c.kind = 'module'
      )
  LOOP
    INSERT INTO public.certificates (
      user_id, module_id, kind, code, score, hours, study_time_seconds, completion_percentage,
      user_name_snapshot, module_name_snapshot, user_photo_snapshot, status, issued_at
    ) VALUES (
      v_user_id, v_module.id, 'module',
      public.generate_unique_certificate_code('module', v_module.slug),
      100, 1, 3600, 100.00,
      COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
      COALESCE(v_module.title, 'Módulo Educacional'),
      v_profile.avatar_url, 'demo', now()
    );
    v_created := v_created + 1;
  END LOOP;

  IF COALESCE(p_include_final, false) AND NOT EXISTS (
    SELECT 1 FROM public.certificates c WHERE c.user_id = v_user_id AND c.kind = 'final'
  ) THEN
    INSERT INTO public.certificates (
      user_id, module_id, kind, code, score, hours, study_time_seconds, completion_percentage,
      user_name_snapshot, module_name_snapshot, user_photo_snapshot, status, issued_at
    ) VALUES (
      v_user_id, NULL, 'final',
      public.generate_unique_certificate_code('final', NULL),
      100, 1, 3600, 100.00,
      COALESCE(v_profile.full_name, 'Aluno S.O.S Saber'),
      'Formação Integral em Primeiros Socorros & Atendimento Pré-Hospitalar',
      v_profile.avatar_url, 'demo', now()
    );
    v_created := v_created + 1;
  END IF;

  RETURN jsonb_build_object('created', v_created);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.tester_set_demo_certificates(uuid[], boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tester_set_demo_certificates(uuid[], boolean) TO authenticated;

-- Apaga os ajustes e os certificados de demonstração do Testador logado.
CREATE OR REPLACE FUNCTION public.tester_reset()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;
  IF NOT public.has_platform_role(v_user_id, ARRAY['tester']::public.platform_role[]) THEN
    RAISE EXCEPTION 'Apenas o cargo Testador pode restaurar o modo de teste.';
  END IF;

  DELETE FROM public.tester_overrides WHERE user_id = v_user_id;
  DELETE FROM public.certificates WHERE user_id = v_user_id AND status = 'demo';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.tester_reset() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tester_reset() TO authenticated;

-- =========================================================
-- 3. VALIDAÇÃO PÚBLICA: 'demo' nunca é válido
-- =========================================================
CREATE OR REPLACE FUNCTION public.validate_certificate_code(
  p_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cert record;
BEGIN
  SELECT 
    c.id,
    c.code,
    c.kind,
    c.status,
    c.score,
    c.hours,
    c.study_time_seconds,
    c.issued_at,
    c.user_name_snapshot,
    c.module_name_snapshot,
    c.user_photo_snapshot,
    c.revoked_at,
    c.revocation_reason
  INTO v_cert
  FROM public.certificates c
  WHERE UPPER(c.code) = UPPER(TRIM(p_code));

  IF v_cert.id IS NULL THEN
    RETURN jsonb_build_object(
      'found', false,
      'status', 'NOT_FOUND',
      'message', 'Certificado não encontrado. Verifique o código informado.'
    );
  END IF;

  IF v_cert.status = 'revoked' THEN
    RETURN jsonb_build_object(
      'found', true,
      'status', 'REVOKED',
      'code', v_cert.code,
      'revoked_at', v_cert.revoked_at,
      'revocation_reason', COALESCE(v_cert.revocation_reason, 'Documento revogado pela administração.'),
      'message', 'Este certificado foi revogado pela administração.'
    );
  END IF;

  IF v_cert.status = 'demo' THEN
    RETURN jsonb_build_object(
      'found', true,
      'status', 'DEMO',
      'code', v_cert.code,
      'message', 'Certificado de demonstração, sem validade.'
    );
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'status', 'ACTIVE',
    'id', v_cert.id,
    'code', v_cert.code,
    'kind', v_cert.kind,
    'student_name', COALESCE(v_cert.user_name_snapshot, 'Aluno S.O.S Saber'),
    'student_photo', v_cert.user_photo_snapshot,
    'module_name', COALESCE(v_cert.module_name_snapshot, 'Curso de Primeiros Socorros'),
    'score', v_cert.score,
    'hours', v_cert.hours,
    'study_time_seconds', v_cert.study_time_seconds,
    'issued_at', v_cert.issued_at,
    'message', 'Certificado Válido e Autêntico.'
  );
END;
$$;

-- Esta função é propositadamente pública (anon e authenticated) para consulta pública de autenticidade por código único.
REVOKE ALL ON FUNCTION public.validate_certificate_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_certificate_code(text) TO anon, authenticated, service_role;
