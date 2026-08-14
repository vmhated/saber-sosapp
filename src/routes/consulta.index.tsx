import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone, MapPin, Navigation, Info, Shield, Search, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { fetchEmergencyServices, fetchProfile, qk } from "@/lib/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/consulta/")({
  head: () => ({
    meta: [
      { title: "Unidades e Emergência — S.O.S Saber" },
      { name: "description", content: "Acesso rápido a números de emergência (SAMU, Polícia, Bombeiros) e localização de unidades de saúde próximas." },
    ],
  }),
  component: EmergencyCentral,
});

const EMERGENCY_NUMBERS = [
  { name: "SAMU", number: "192", desc: "Atendimento médico de urgência", icon: "🚑" },
  { name: "Polícia Militar", number: "190", desc: "Emergências relacionadas à segurança", icon: "🚓" },
  { name: "Corpo de Bombeiros", number: "193", desc: "Incêndios, resgates e outras emergências", icon: "🚒" },
];

const CITIES = ["Graça - CE", "Mucambo - CE", "Pacujá - CE"];

function EmergencyCentral() {
  const { user } = useAuth();
  const [locationMode, setLocationMode] = useState<"current" | "reference" | "manual">("reference");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [isForSelf, setIsForSelf] = useState<boolean>(true);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => (user?.id ? fetchProfile(user.id) : null),
    enabled: !!user,
  });

  const cityToFetch = locationMode === "reference" ? profile?.reference_city || profile?.department || CITIES[0] : selectedCity;

  const { data: services, isLoading } = useQuery({
    queryKey: ["emergency-services", cityToFetch],
    queryFn: () => fetchEmergencyServices(cityToFetch || undefined),
  });

  useEffect(() => {
    if (profile?.reference_city || profile?.department) {
      setSelectedCity(profile.reference_city || profile.department || "");
    }
  }, [profile]);

  const handleUseCurrentLocation = () => {
    setLocationMode("current");
    // In a real app, trigger navigator.geolocation
  };

  return (
    <div className="min-h-screen bg-background pb-20 pt-4 sm:pt-8">
      <div className="mx-auto max-w-4xl px-4">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-primary flex items-center gap-2">
              🚑 Unidades e Emergência
            </h1>
            <p className="mt-2 text-muted-foreground">
              Números de urgência e localização de hospitais e pronto-atendimento.
            </p>
          </div>
        </div>

        <div className="grid gap-6">
          {/* Section 1: Official Emergency Numbers */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Está diante de uma emergência?</CardTitle>
              <CardDescription>
                Se houver risco imediato, entre em contato com o serviço de emergência apropriado.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {EMERGENCY_NUMBERS.map((n) => (
                <Button
                  key={n.number}
                  asChild
                  variant="outline"
                  className="h-auto flex-col items-start gap-1 p-4 text-left hover:bg-white hover:text-primary transition-colors border-primary/20"
                >
                  <a href={`tel:${n.number}`}>
                    <div className="flex w-full items-center justify-between">
                      <span className="text-2xl">{n.icon}</span>
                      <Phone className="size-4 text-primary" />
                    </div>
                    <span className="mt-2 font-bold text-lg">{n.name}</span>
                    <span className="text-2xl font-black text-primary">{n.number}</span>
                    <span className="text-xs text-muted-foreground mt-1">{n.desc}</span>
                  </a>
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* Section 2: Location Selector */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="size-5 text-primary" />
                Encontrar atendimento próximo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between border-b pb-4">
                <span className="text-sm font-medium">Procurando atendimento para:</span>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant={isForSelf ? "default" : "outline"}
                    onClick={() => setIsForSelf(true)}
                    className="rounded-full"
                  >
                    Para mim
                  </Button>
                  <Button 
                    size="sm" 
                    variant={!isForSelf ? "default" : "outline"}
                    onClick={() => setIsForSelf(false)}
                    className="rounded-full"
                  >
                    Para outra pessoa
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Button
                  variant={locationMode === "current" ? "default" : "outline"}
                  className="justify-start gap-2"
                  onClick={handleUseCurrentLocation}
                >
                  <Navigation className="size-4" />
                  Localização atual
                </Button>
                <Button
                  variant={locationMode === "reference" ? "default" : "outline"}
                  className="justify-start gap-2"
                  onClick={() => setLocationMode("reference")}
                >
                  <Shield className="size-4" />
                  {profile?.reference_city || profile?.department || "Cidade de referência"}
                </Button>
                <div className="relative">
                  <select
                    className="w-full h-10 px-3 py-2 text-sm border rounded-md bg-background appearance-none pr-8 focus:outline-none focus:ring-2 focus:ring-primary"
                    value={selectedCity}
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      setLocationMode("manual");
                    }}
                  >
                    <option value="" disabled>Escolher outra cidade</option>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronRight className="absolute right-2 top-1/2 -translate-y-1/2 size-4 pointer-events-none rotate-90" />
                </div>
              </div>

              {/* Results List */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold flex items-center gap-2">
                    Serviços em {cityToFetch || "Sua região"}
                  </h3>
                  {isLoading && <span className="text-xs text-muted-foreground animate-pulse">Buscando...</span>}
                </div>

                <div className="space-y-4">
                  {isLoading ? (
                    [1, 2].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
                  ) : services?.length ? (
                    services.map(s => (
                      <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-xl gap-4 hover:border-primary/30 transition-colors">
                        <div className="flex gap-4">
                          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                            <Info className="size-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-sm sm:text-base">{s.name}</p>
                              {s.verified && (
                                <span className="bg-primary/10 text-primary text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                                  ✓ Verificado
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{s.address}</p>
                            <p className="text-[10px] text-muted-foreground mt-1 uppercase font-semibold">
                              {s.type === 'hospital' ? '🏥 Hospital' : '🩺 Unidade de Saúde'}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          {s.phone && (
                            <Button size="sm" variant="outline" className="flex-1 sm:flex-none gap-2 rounded-full" asChild>
                              <a href={`tel:${s.phone}`}>
                                <Phone className="size-3.5" /> Ligar
                              </a>
                            </Button>
                          )}
                          <Button size="sm" className="flex-1 sm:flex-none gap-2 rounded-full">
                            <Navigation className="size-3.5" /> Rota
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 border border-dashed rounded-xl">
                      <Search className="size-8 text-muted-foreground mx-auto mb-2 opacity-20" />
                      <p className="text-sm text-muted-foreground">Nenhum serviço verificado encontrado nesta localização.</p>
                      <Button variant="link" size="sm" className="mt-2">Pesquisar via Google Maps</Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="text-center p-6 border-t mt-4">
            <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
              O S.O.S Saber é uma plataforma educacional. As informações apresentadas não substituem orientação ou atendimento de profissionais de emergência.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}