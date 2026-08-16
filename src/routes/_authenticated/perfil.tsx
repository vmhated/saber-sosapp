import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { useProfile, useCertificates } from "@/hooks/use-platform";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveProfile } from "@/lib/queries";
import { toast } from "sonner";
import { ChevronRight, MapPin, User, Shield, Zap, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil — S.O.S Saber" },
      { name: "description", content: "Gerencie seus dados de conta e preferências na plataforma S.O.S Saber." },
      { property: "og:title", content: "Perfil — S.O.S Saber" },
      { property: "og:description", content: "Gerencie seus dados e preferências." },
    ],
  }),
  component: ProfilePage,
});

const CITIES = ["Graça - CE", "Mucambo - CE", "Pacujá - CE"];

function ProfilePage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const { data: profileCertificates } = useCertificates();
  const qc = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [referenceCity, setReferenceCity] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setReferenceCity(profile.department || "");
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      await saveProfile(user.id, { 
        full_name: fullName,
        reference_city: referenceCity,
        department: referenceCity
      });
      
      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Perfil atualizado com sucesso!");

      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Perfil atualizado com sucesso!");
    } catch (err: any) {
      toast.error(`Erro ao salvar: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader 
        title="Meu Perfil" 
        description="Gerencie seus dados pessoais e preferências da plataforma." 
      />

      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <div className="h-20 bg-primary/10 flex items-center justify-center">
              <User className="size-10 text-primary opacity-20" />
            </div>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <h3 className="font-bold text-lg">{fullName || user?.email?.split('@')[0]}</h3>
                <p className="text-xs text-muted-foreground mt-1">{user?.email}</p>
                
                {referenceCity && (
                  <div className="mt-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent text-[10px] font-bold text-accent-foreground uppercase tracking-wider">
                    <MapPin className="size-3" /> {referenceCity}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <nav className="space-y-1">
            <Button variant="ghost" className="w-full justify-start gap-2 rounded-xl text-primary font-bold bg-primary/5">
              <User className="size-4" /> Dados Pessoais
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2 rounded-xl text-muted-foreground hover:text-foreground">
              <Shield className="size-4" /> Segurança
            </Button>
          </nav>
        </aside>

        <main>
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Conta</CardTitle>
              <CardDescription>
                Atualize suas informações. Sua cidade de referência ajuda a encontrar atendimento mais rápido na Central de Emergência.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Nome Completo</Label>
                  <Input 
                    id="fullName" 
                    placeholder="Seu nome completo" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">Cidade de Referência</Label>
                  <div className="relative">
                    <select
                      id="city"
                      className="w-full h-10 px-3 py-2 text-sm border rounded-md bg-background appearance-none pr-8 focus:outline-none focus:ring-2 focus:ring-primary"
                      value={referenceCity}
                      onChange={(e) => setReferenceCity(e.target.value)}
                    >
                      <option value="" disabled>Selecione sua cidade</option>
                      {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <ChevronRight className="absolute right-2 top-1/2 -translate-y-1/2 size-4 pointer-events-none rotate-90" />
                  </div>
                  <p className="text-[10px] text-muted-foreground italic">
                    Utilizada apenas como fallback para localização de serviços na Central de Emergência.
                  </p>
                </div>

                <div className="pt-4 border-t">
                  <Button type="submit" disabled={isSaving || isLoading} className="rounded-full px-8">
                    {isSaving ? "Salvando..." : "Salvar Alterações"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          
          <div className="mt-8 space-y-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-5 text-primary" />
              <h2 className="text-xl font-bold">Histórico de Desempenho</h2>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2">
              {profileCertificates && profileCertificates.length > 0 ? (
                profileCertificates.map((cert) => (
                  <Card key={cert.id} className="overflow-hidden border-primary/10 hover:border-primary/30 transition-all group">
                    <CardHeader className="pb-3 bg-primary/5">
                      <div className="flex items-center justify-between">
                        <Zap className="size-5 text-primary" />
                        <span className="text-[10px] font-bold text-success uppercase tracking-wider">Módulo Concluído</span>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <h4 className="font-bold text-sm truncate">{cert.module_title || "Módulo"}</h4>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Score Final</p>
                          <p className="text-lg font-black text-primary">{cert.score}%</p>
                        </div>
                        <div className="text-right space-y-0.5">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Data</p>
                          <p className="text-xs font-semibold">{new Date(cert.issued_at).toLocaleDateString('pt-BR')}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="col-span-full border-dashed">
                  <CardContent className="py-12 flex flex-col items-center justify-center text-center">
                    <div className="size-12 rounded-full bg-muted flex items-center justify-center mb-4">
                      <Zap className="size-6 text-muted-foreground opacity-20" />
                    </div>
                    <h3 className="font-bold text-muted-foreground">Nenhuma avaliação concluída</h3>
                    <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                      Conclua os simulados dos módulos para visualizar seu histórico de desempenho aqui.
                    </p>
                    <Button asChild variant="outline" size="sm" className="mt-6 rounded-full">
                      <Link to="/modulos">Ir para Módulos</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}