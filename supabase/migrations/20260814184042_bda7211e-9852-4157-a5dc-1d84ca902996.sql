-- 2. Tabela de Convites
CREATE TABLE IF NOT EXISTS public.admin_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role public.app_role NOT NULL,
    invited_by UUID NOT NULL REFERENCES auth.users(id),
    token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (timezone('utc'::text, now()) + interval '7 days') NOT NULL
);

-- 3. Permissões (GRANT)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_invites TO authenticated;
GRANT ALL ON public.admin_invites TO service_role;
GRANT SELECT ON public.admin_invites TO anon;

-- 4. RLS
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can manage invites"
ON public.admin_invites
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Anyone can view their own invite by token"
ON public.admin_invites
FOR SELECT
TO anon, authenticated
USING (token IS NOT NULL);

-- 5. Função para processar o convite após signup
CREATE OR REPLACE FUNCTION public.process_admin_invite()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_invite public.admin_invites%ROWTYPE;
BEGIN
    -- Procurar convite pendente para o e-mail do novo usuário
    SELECT * INTO v_invite
    FROM public.admin_invites
    WHERE email = NEW.email AND status = 'pending' AND expires_at > now()
    LIMIT 1;

    IF FOUND THEN
        -- Atribuir o role correspondente
        INSERT INTO public.platform_user_roles (user_id, role)
        VALUES (NEW.id, v_invite.role)
        ON CONFLICT (user_id, role) DO NOTHING;

        -- Marcar convite como aceito
        UPDATE public.admin_invites
        SET status = 'accepted'
        WHERE id = v_invite.id;
    END IF;

    RETURN NEW;
END;
$$;

-- 6. Trigger no profiles (ou auth.users)
DROP TRIGGER IF EXISTS on_auth_user_created_process_invite ON auth.users;
CREATE TRIGGER on_auth_user_created_process_invite
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.process_admin_invite();

-- 7. Revogar EXECUTE da função de trigger para papéis não administrativos
REVOKE EXECUTE ON FUNCTION public.process_admin_invite() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_admin_invite() TO service_role;
