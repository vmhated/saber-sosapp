import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import {
  useProfile,
  useRole,
  useLearningPath,
  useCertificates,
  useAttempts,
  useModules,
} from "@/hooks/use-platform";
import { TesterPanel, type TesterModeValues } from "@/components/profile/TesterPanel";
import { useGamification } from "@/hooks/use-gamification";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { applyTesterMode, qk, resetTesterMode, saveProfile } from "@/lib/queries";
import { ProfileIdentity } from "@/components/profile/ProfileIdentity";
import { ProfileSummary } from "@/components/profile/ProfileSummary";
import { ProfileTrail } from "@/components/profile/ProfileTrail";
import { ProfileAchievements } from "@/components/profile/ProfileAchievements";
import { ProfileCertificates } from "@/components/profile/ProfileCertificates";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";
import { AnyCertificateData, certificateFromRow } from "@/components/certificates/types";
import type { Certificate } from "@/lib/platform";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Meu Perfil — S.O.S Saber" },
      {
        name: "description",
        content: "Seu nível, sua trilha de módulos, conquistas e certificados no S.O.S Saber.",
      },
      { property: "og:title", content: "Meu Perfil — S.O.S Saber" },
      {
        property: "og:description",
        content: "Sua trilha e suas conquistas no S.O.S Saber.",
      },
    ],
  }),
  component: ProfilePage,
});

const CITIES = ["Graça", "Mucambo", "Pacujá"];

/** Older profiles store the city as "Graça - CE"; the form and the header use just "Graça". */
function normalizeCity(value?: string | null): string {
  return (value ?? "").replace(/\s*[-,]\s*CE\s*$/i, "").trim();
}

function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { roles, isTester } = useRole();
  const { states, totalSeconds, isLoading: isPathLoading } = useLearningPath();
  const { data: certificates } = useCertificates();
  const { data: attempts } = useAttempts();
  const { data: modules } = useModules();
  const gamification = useGamification();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [referenceCity, setReferenceCity] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [selectedCert, setSelectedCert] = useState<AnyCertificateData | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setReferenceCity(normalizeCity(profile.reference_city || profile.department));
    }
  }, [profile]);

  const totalModulesCount = modules?.length || states.length || 0;
  const lessonsTotal = useMemo(
    () => states.reduce((sum, s) => sum + s.lessons.length, 0),
    [states],
  );
  const averageScore = useMemo(() => {
    if (!attempts || attempts.length === 0) return null;
    const total = attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0);
    return Math.round(total / attempts.length);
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
      toast.success("Perfil salvo.");
      setSettingsOpen(false);
    } catch (err: any) {
      toast.error(`Não foi possível salvar o perfil: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const testerMode = useMemo(() => {
    const certs = certificates ?? [];
    const demo = certs.filter((c) => c.status === "demo");
    const real = certs.filter((c) => c.status === "active");
    const initial: TesterModeValues = {
      xp: gamification.xp.total,
      achievementKeys: gamification.achievements.filter((a) => a.unlocked).map((a) => a.key),
      moduleIds: demo.flatMap((c) => (c.kind === "module" && c.module_id ? [c.module_id] : [])),
      includeFinal: demo.some((c) => c.kind === "final"),
    };
    return {
      initial,
      achievements: gamification.achievements.map((a) => ({ key: a.key, title: a.title })),
      modules: (modules ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        hasRealCertificate: real.some((c) => c.kind === "module" && c.module_id === m.id),
      })),
      hasRealFinal: real.some((c) => c.kind === "final"),
    };
  }, [certificates, modules, gamification]);

  const refreshTesterMode = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.testerOverrides(user?.id) }),
      qc.invalidateQueries({ queryKey: qk.certificates(user?.id) }),
      qc.invalidateQueries({ queryKey: qk.achievements(user?.id) }),
    ]);

  const handleApplyTesterMode = async (values: TesterModeValues) => {
    if (!user) return;
    try {
      await applyTesterMode(user.id, values);
      await refreshTesterMode();
      toast.success("Modo de teste aplicado.");
    } catch (err: any) {
      toast.error(`Não foi possível aplicar: ${err.message}`);
    }
  };

  const handleResetTesterMode = async () => {
    try {
      await resetTesterMode();
      await refreshTesterMode();
      toast.success("Progresso real restaurado.");
    } catch (err: any) {
      toast.error(`Não foi possível aplicar: ${err.message}`);
    }
  };

  const handleOpenCertificate = (cert: Certificate) => {
    setSelectedCert(
      certificateFromRow(cert, { profile, modules, totalModules: totalModulesCount }),
    );
    setCertModalOpen(true);
  };

  if (isProfileLoading || isPathLoading) {
    return (
      <div className="space-y-10" aria-busy="true">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <Skeleton className="size-28 rounded-full sm:size-32" />
          <div className="w-full flex-1 space-y-4">
            <Skeleton className="h-9 w-2/3 rounded-lg" />
            <Skeleton className="h-4 w-1/3 rounded" />
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        </div>
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Aluno";

  return (
    <div className="stack-page">
      <ProfileIdentity
        userId={user?.id || ""}
        name={displayName}
        avatarUrl={profile?.avatar_url || null}
        roles={roles}
        city={normalizeCity(profile?.reference_city || profile?.department) || null}
        createdAt={(profile as any)?.created_at || (user as any)?.created_at}
        level={gamification.level}
        xpTotal={gamification.xp.total}
        xpInput={gamification.input}
        xpOverridden={gamification.overridden}
        onEdit={() => setSettingsOpen(true)}
      />

      <ProfileSummary
        modulesDone={gamification.input.modulesCompleted}
        modulesTotal={totalModulesCount}
        lessonsDone={gamification.input.lessonsCompleted}
        lessonsTotal={lessonsTotal}
        averageScore={averageScore}
        studySeconds={totalSeconds}
      />

      {isTester && (
        <TesterPanel
          initial={testerMode.initial}
          achievements={testerMode.achievements}
          modules={testerMode.modules}
          hasRealFinal={testerMode.hasRealFinal}
          onApply={handleApplyTesterMode}
          onReset={handleResetTesterMode}
        />
      )}

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <section aria-labelledby="trilha-title" className="min-w-0 space-y-6">
          <h2 id="trilha-title" className="text-lg font-bold tracking-tight">
            Sua trilha
          </h2>
          <ProfileTrail states={states} />
        </section>

        <aside className="min-w-0 space-y-12">
          <ProfileAchievements achievements={gamification.achievements} />
          <ProfileCertificates certificates={certificates ?? []} onOpen={handleOpenCertificate} />
        </aside>
      </div>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-md rounded-3xl border-border bg-card p-6 sm:p-8">
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="text-xl font-bold">Editar perfil</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Seu nome aparece nos certificados. A cidade define quais serviços a Central S.O.S
              mostra primeiro.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProfile} className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label htmlFor="editName">Nome completo</Label>
              <Input
                id="editName"
                autoComplete="name"
                placeholder="Seu nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="editEmail">E-mail</Label>
              <Input
                id="editEmail"
                disabled
                value={user?.email || ""}
                aria-describedby="editEmailHint"
                className="bg-muted"
              />
              <p id="editEmailHint" className="text-xs text-muted-foreground">
                O e-mail da conta não pode ser alterado aqui.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="editCity">Cidade</Label>
              <div className="relative">
                <select
                  id="editCity"
                  className="h-11 w-full appearance-none rounded-xl border border-border bg-background px-3.5 pr-9 text-base sm:h-10 sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  value={referenceCity}
                  onChange={(e) => setReferenceCity(e.target.value)}
                >
                  <option value="" disabled>
                    Selecione sua cidade
                  </option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}, CE
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border pt-5 sm:flex sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSettingsOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                loading={isSaving}
                loadingText="Salvando..."
              >
                Salvar perfil
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <CertificatePreviewModal
        certificate={selectedCert}
        open={certModalOpen}
        onOpenChange={setCertModalOpen}
      />
    </div>
  );
}
