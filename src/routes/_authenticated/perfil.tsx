import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import {
  useProfile,
  useRole,
  useLearningPath,
  useCertificates,
  useAttempts,
  useAchievements,
  useModules,
} from "@/hooks/use-platform";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { saveProfile } from "@/lib/queries";
import { toast } from "sonner";
import {
  User,
  Shield,
  MapPin,
  ChevronRight,
  BookOpen,
  Award,
  Sparkles,
  Settings,
  ArrowRight,
  CheckCircle2,
  Lock,
  Clock,
  Eye,
  Download,
  Loader2,
  Calendar,
} from "lucide-react";
import { ProfileHero } from "@/components/profile/ProfileHero";
import { ProfileJourneyStats } from "@/components/profile/ProfileJourneyStats";
import { ProfileContinueCard } from "@/components/profile/ProfileContinueCard";
import { ProfileLevelSection } from "@/components/profile/ProfileLevelSection";
import { ProfileAchievements } from "@/components/profile/ProfileAchievements";
import { ProfilePerformanceChart } from "@/components/profile/ProfilePerformanceChart";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";
import {
  ModuleCertificateData,
  FinalCertificateData,
  AnyCertificateData,
} from "@/components/certificates/types";
import { formatDate } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu Perfil — S.O.S Saber" },
      {
        name: "description",
        content:
          "Central pessoal do aluno: progresso, conquistas, certificados e configurações de conta.",
      },
      { property: "og:title", content: "Meu Perfil — S.O.S Saber" },
      {
        property: "og:description",
        content: "Sua central educacional e preferências no S.O.S Saber.",
      },
    ],
  }),
  component: ProfilePage,
});

const CITIES = ["Graça", "Mucambo", "Pacujá"];

function formatStudyTimeSeconds(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0min";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? `${minutes}min` : ""}`.trim();
  }
  return `${minutes}min`;
}

function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { roles } = useRole();
  const { states, current, totalSeconds, isLoading: isPathLoading } = useLearningPath();
  const { data: realCertificates, isLoading: isCertsLoading } = useCertificates();
  const { data: attempts } = useAttempts();
  const { data: userAchievements } = useAchievements();
  const { data: modules } = useModules();

  // Settings / Edit Profile Dialog state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [referenceCity, setReferenceCity] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Certificate Modal Preview
  const [selectedCert, setSelectedCert] = useState<AnyCertificateData | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setReferenceCity(profile.reference_city || profile.department || "");
    }
  }, [profile]);

  // Derived real metrics
  const completedModulesCount = useMemo(() => states.filter((s) => s.passed).length, [states]);
  const totalModulesCount = modules?.length || states.length || 8;
  const certificatesCount = realCertificates?.length || 0;

  const avgQuizScore = useMemo(() => {
    if (!attempts || attempts.length === 0) return 0;
    const totalScore = attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0);
    return Math.round(totalScore / attempts.length);
  }, [attempts]);

  const highScore = useMemo(() => {
    if (!attempts || attempts.length === 0) return 0;
    return attempts.reduce((max, a) => Math.max(max, Number(a.score) || 0), 0);
  }, [attempts]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      await saveProfile(user.id, {
        full_name: fullName,
        reference_city: referenceCity,
        department: referenceCity,
      });

      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Perfil atualizado com sucesso!");
      setSettingsOpen(false);
    } catch (err: any) {
      toast.error(`Erro ao salvar: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenCertificate = (cert: any) => {
    const isFinal = cert.kind === "final";
    const module = modules?.find((m) => m.id === cert.module_id);

    const certData: AnyCertificateData = isFinal
      ? ({
          id: cert.id,
          kind: "final",
          studentName:
            cert.user_name_snapshot ||
            profile?.full_name ||
            user?.email?.split("@")[0] ||
            "Aluno S.O.S Saber",
          studentPhoto: cert.user_photo_snapshot || profile?.avatar_url || null,
          completedModules: totalModulesCount,
          totalModules: totalModulesCount,
          averageScore: cert.score,
          totalTime: formatStudyTimeSeconds(cert.study_time_seconds || totalSeconds),
          completionDate: formatDate(cert.issued_at),
          certificateCode: cert.code,
          verificationUrl: `${window.location.origin}/certificados/validar/${cert.code}`,
          status: "CERTIFICATE_AVAILABLE",
        } as FinalCertificateData)
      : ({
          id: cert.id,
          kind: "module",
          studentName:
            cert.user_name_snapshot ||
            profile?.full_name ||
            user?.email?.split("@")[0] ||
            "Aluno S.O.S Saber",
          studentPhoto: cert.user_photo_snapshot || profile?.avatar_url || null,
          moduleName: cert.module_name_snapshot || module?.title || "Módulo Especializado",
          score: cert.score,
          moduleTime: formatStudyTimeSeconds(cert.study_time_seconds || 0),
          completionDate: formatDate(cert.issued_at),
          certificateCode: cert.code,
          verificationUrl: `${window.location.origin}/certificados/validar/${cert.code}`,
          status: "CERTIFICATE_AVAILABLE",
          moduleId: cert.module_id,
          moduleSlug: module?.slug,
        } as ModuleCertificateData);

    setSelectedCert(certData);
    setCertModalOpen(true);
  };

  const isLoading = isProfileLoading || isPathLoading;

  if (isLoading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-10 w-48 bg-muted rounded-xl" />
        <div className="h-56 bg-muted/60 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-muted/60 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Minha Central Pessoal"
        description="Acompanhe sua evolução educacional, conquistas, certificados e informações de conta."
      />

      {/* Main Hero Card */}
      <ProfileHero
        userId={user?.id || ""}
        fullName={profile?.full_name || null}
        email={user?.email}
        avatarUrl={profile?.avatar_url || null}
        roles={roles}
        level={profile?.level || 1}
        xp={profile?.xp || 0}
        referenceCity={profile?.reference_city || profile?.department}
        createdAt={(profile as any)?.created_at || (user as any)?.created_at}
        onEditClick={() => setSettingsOpen(true)}
      />

      {/* 2-Column Responsive Layout */}
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* COLUMN 1: MAIN EDUCATIONAL STREAM */}
        <main className="space-y-8 min-w-0">
          {/* Journey Stats */}
          <ProfileJourneyStats
            completedModulesCount={completedModulesCount}
            totalModulesCount={totalModulesCount}
            certificatesCount={certificatesCount}
            avgQuizScore={avgQuizScore}
            studyTimeSeconds={totalSeconds}
          />

          {/* Continue Card */}
          <ProfileContinueCard currentState={current} />

          {/* Modules Progress */}
          <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                <BookOpen className="size-4 text-primary" /> Meus Módulos em Andamento
              </h3>
              <Button asChild variant="ghost" size="sm" className="text-xs font-bold text-primary">
                <Link to="/modulos">Ver Todos</Link>
              </Button>
            </div>

            <div className="space-y-3">
              {states.map((state) => {
                const { module, percent, passed, unlocked } = state;
                return (
                  <div
                    key={module.id}
                    className="p-4 rounded-2xl border border-border bg-card/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                          Módulo {module.order_index}
                        </span>
                        {passed && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-extrabold uppercase flex items-center gap-1">
                            <CheckCircle2 className="size-3" /> Concluído
                          </span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-sm text-foreground truncate">
                        {module.title}
                      </h4>
                      <Progress value={percent} className="h-2 bg-muted max-w-md" />
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-xs font-mono font-bold text-foreground">
                        {percent}%
                      </span>

                      <Button
                        asChild
                        size="sm"
                        variant={passed ? "outline" : "default"}
                        className="rounded-full text-xs font-bold gap-1"
                      >
                        <Link to="/modulos/$slug" params={{ slug: module.slug }}>
                          {passed ? "Rever Módulo" : percent > 0 ? "Continuar" : "Iniciar"}
                          <ChevronRight className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Performance Chart */}
          <ProfilePerformanceChart attempts={attempts || []} />
        </main>

        {/* COLUMN 2: SECONDARYHub STREAM */}
        <aside className="space-y-8 min-w-0">
          {/* Level & XP Rules */}
          <ProfileLevelSection level={profile?.level || 1} xp={profile?.xp || 0} />

          {/* My Certificates */}
          <div className="soft-card border border-border bg-card/70 backdrop-blur-md rounded-3xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
                <Award className="size-4 text-amber-500" /> Meus Certificados
              </h3>
              <Button asChild variant="ghost" size="sm" className="text-xs font-bold text-primary">
                <Link to="/certificados">Ver Todos</Link>
              </Button>
            </div>

            {!realCertificates || realCertificates.length === 0 ? (
              <div className="p-5 rounded-2xl bg-muted/40 text-center space-y-3">
                <p className="text-xs text-muted-foreground font-semibold">
                  "Seu primeiro certificado está esperando por você."
                </p>
                <Button
                  asChild
                  size="sm"
                  className="rounded-full bg-primary text-primary-foreground text-xs font-bold"
                >
                  <Link to="/modulos">Começar um Módulo</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {realCertificates.slice(0, 3).map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-2xl border border-border bg-card/50 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[9px] font-black uppercase text-primary tracking-widest block">
                          {cert.kind === "final" ? "Formação Integral" : "Certificado de Módulo"}
                        </span>
                        <h4 className="font-extrabold text-xs text-foreground truncate">
                          {cert.module_title || cert.module_name_snapshot || "Módulo Educacional"}
                        </h4>
                      </div>
                      <Award className="size-4 text-amber-500 shrink-0 mt-0.5" />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                      <span>
                        Nota: <strong className="text-emerald-600 font-bold">{cert.score}%</strong>
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenCertificate(cert)}
                        className="h-7 text-[11px] font-bold text-primary px-2"
                      >
                        <Eye className="size-3 mr-1" /> Visualizar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Achievements */}
          <ProfileAchievements
            userAchievements={userAchievements || []}
            completedModulesCount={completedModulesCount}
            certificatesCount={certificatesCount}
            highScore={highScore}
          />
        </aside>
      </div>

      {/* EDIT PROFILE & SETTINGS DIALOG */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 sm:p-8 bg-card border-border">
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
              <Settings className="size-5 text-primary" /> Configurações da Conta
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Atualize seus dados pessoais e cidade de referência para a Central de Emergência.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProfile} className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label
                htmlFor="editName"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Nome Completo
              </Label>
              <Input
                id="editName"
                placeholder="Seu nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded-xl border-border bg-background text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="editEmail"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Endereço de E-mail (Somente Leitura)
              </Label>
              <Input
                id="editEmail"
                disabled
                value={user?.email || ""}
                className="rounded-xl border-border bg-muted text-sm font-mono opacity-80 cursor-not-allowed"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="editCity"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Cidade de Referência
              </Label>
              <div className="relative">
                <select
                  id="editCity"
                  className="w-full h-10 px-3 py-2 text-sm border rounded-xl border-border bg-background appearance-none pr-8 focus:outline-none focus:ring-2 focus:ring-primary"
                  value={referenceCity}
                  onChange={(e) => setReferenceCity(e.target.value)}
                >
                  <option value="" disabled>
                    Selecione sua cidade
                  </option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c} - CE
                    </option>
                  ))}
                </select>
                <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 size-4 pointer-events-none rotate-90 text-muted-foreground" />
              </div>
              <p className="text-[11px] text-muted-foreground italic">
                Utilizada para priorizar serviços na Central de Atendimento de Emergência.
              </p>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSettingsOpen(false)}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                loading={isSaving}
                loadingText="Salvando..."
                className="rounded-full bg-primary text-primary-foreground font-bold text-xs px-6 shadow-sm"
              >
                Salvar Alterações
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Certificate Modal Preview */}
      <CertificatePreviewModal
        certificate={selectedCert}
        open={certModalOpen}
        onOpenChange={setCertModalOpen}
      />
    </div>
  );
}
