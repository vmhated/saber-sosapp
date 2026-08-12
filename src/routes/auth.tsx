import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ mode: z.enum(["login", "signup"]).optional() }),
  head: () => ({
    meta: [
      { title: "Entrar — S.O.S Saber" },
      { name: "description", content: "Acesse sua conta S.O.S Saber para salvar seu progresso, fazer simulados e emitir certificados." },
      { property: "og:title", content: "Entrar — S.O.S Saber" },
      { property: "og:description", content: "Acesse sua conta para salvar seu progresso na formação em primeiros socorros." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const [tab, setTab] = useState<"login" | "signup">(mode ?? "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => { if (ready && user) navigate({ to: "/dashboard", replace: true }); }, [ready, user, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (tab === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return toast.error(error.message);
      navigate({ to: "/dashboard", replace: true });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });
      setLoading(false);
      if (error) return toast.error(error.message);
      if (!data.session) { setSent(true); return; }
      navigate({ to: "/dashboard", replace: true });
    }
  }

  async function handleGoogle() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    setLoading(false);
    if (result?.error) toast.error("Não foi possível entrar com o Google.");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <Logo />
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Aprenda hoje o que pode salvar uma vida amanhã.
          </h2>
          <p className="mt-4 max-w-md text-sm opacity-90">
            Sua conta guarda o progresso das aulas, o tempo de estudo, os resultados dos simulados e os certificados
            conquistados.
          </p>
        </div>
        <p className="text-xs opacity-75">Conteúdo educativo. Em emergências reais, acione o 192.</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden"><Logo /></div>
          <h1 className="mt-8 text-2xl font-extrabold tracking-tight">
            {tab === "login" ? "Entrar na plataforma" : "Criar sua conta"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {tab === "login" ? "Continue de onde você parou." : "Leva menos de um minuto."}
          </p>

          {sent ? (
            <div className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm">
              <p className="font-semibold">Confirme seu e-mail</p>
              <p className="mt-1.5 text-muted-foreground">
                Enviamos um link de confirmação para <strong>{email}</strong>. Após confirmar, volte aqui e faça login.
              </p>
              <Button variant="outline" className="mt-4 w-full rounded-full" onClick={() => { setSent(false); setTab("login"); }}>
                Voltar ao login
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
                {(["login", "signup"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`rounded-full py-2 text-sm font-semibold transition-colors ${tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
                  >
                    {t === "login" ? "Entrar" : "Criar conta"}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {tab === "signup" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Nome completo</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Como devemos te chamar?" />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Senha</Label>
                  <Input
                    id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    required minLength={6} autoComplete={tab === "login" ? "current-password" : "new-password"}
                  />
                </div>
                <Button type="submit" disabled={loading} className="h-11 w-full rounded-full text-sm font-semibold">
                  {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                  {tab === "login" ? "Entrar" : "Criar conta"}
                </Button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
              </div>

              <Button variant="outline" className="h-11 w-full rounded-full" onClick={handleGoogle} disabled={loading}>
                Continuar com Google
              </Button>
            </>
          )}

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Quer só dar uma olhada? <Link to="/modulos" className="font-semibold text-primary">Explore sem cadastro</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
