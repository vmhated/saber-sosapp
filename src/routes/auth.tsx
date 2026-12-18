import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";
import { ModernAuth } from "@/components/ui/modern-login-signup";
import { fetchInviteByToken, qk } from "@/lib/queries";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: z.object({
    mode: z.enum(["login", "signup"]).optional(),
    invite: z.string().optional(),
    redirect: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Entrar — S.O.S Saber" },
      {
        name: "description",
        content:
          "Acesse sua conta S.O.S Saber para salvar seu progresso, fazer simulados e emitir certificados.",
      },
      { property: "og:title", content: "Entrar — S.O.S Saber" },
      {
        property: "og:description",
        content: "Acesse sua conta para salvar seu progresso na formação em primeiros socorros.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function getSafeRedirect(target?: string): string {
  if (target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/auth")) {
    return target;
  }
  return "/dashboard";
}

function AuthPage() {
  const { mode, invite: inviteToken, redirect: redirectTo } = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const [tab, setTab] = useState<"login" | "signup">(mode ?? (inviteToken ? "signup" : "login"));
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const destination = getSafeRedirect(redirectTo);

  useEffect(() => {
    if (mode) setTab(mode);
  }, [mode]);

  const { data: invite } = useQuery({
    queryKey: qk.invite(inviteToken ?? ""),
    queryFn: () => fetchInviteByToken(inviteToken!),
    enabled: !!inviteToken,
  });

  useEffect(() => {
    if (ready && user) navigate({ to: destination as any, replace: true });
  }, [ready, user, navigate, destination]);

  async function handleLogin(email: string, password: string): Promise<void> {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          toast.error(
            "E-mail ou senha incorretos. Se ainda não possui uma conta, selecione a aba 'Criar conta' abaixo.",
          );
        } else if (error.message.toLowerCase().includes("email not confirmed")) {
          toast.error(
            "Seu e-mail ainda não foi confirmado. Por favor, verifique sua caixa de entrada.",
          );
        } else {
          toast.error(error.message);
        }
        return;
      }

      navigate({ to: destination as any, replace: true });
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(name: string, email: string, password: string): Promise<void> {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });

      if (error) {
        const message = error.message.toLowerCase();
        const status = (error as { status?: number }).status;
        const code = (error as { code?: string }).code ?? "";
        const isEmailRateLimit =
          status === 429 ||
          code === "over_email_send_rate_limit" ||
          message.includes("rate limit") ||
          message.includes("too many");
        if (message.includes("user already registered")) {
          toast.error(
            "Este e-mail já está cadastrado. Alterne para a aba 'Entrar' para fazer login.",
          );
          setTab("login");
        } else if (isEmailRateLimit) {
          toast.error(
            "Muitos cadastros por e-mail em pouco tempo. Use “Entrar com Google” para continuar sem espera.",
          );
        } else {
          toast.error(error.message);
        }
        return;
      }

      if (!data.session) {
        setSentEmail(email);
        setSent(true);
        return;
      }

      navigate({ to: destination as any, replace: true });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result?.error) toast.error("Não foi possível entrar com o Google.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModernAuth
      tab={tab}
      onTabChange={setTab}
      onLogin={handleLogin}
      onSignup={handleSignup}
      onGoogle={handleGoogle}
      loading={loading}
      sent={sent}
      sentEmail={sentEmail}
      onBackToLogin={() => {
        setSent(false);
        setTab("login");
      }}
      initialEmail={invite?.email}
      initialName={invite?.full_name}
      inviteRole={invite?.role}
      footer={
        <Link
          to="/modulos"
          className="flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Explorar sem cadastro
        </Link>
      }
    />
  );
}
