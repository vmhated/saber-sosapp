import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Award,
  Download,
  Eye,
  ShieldCheck,
  Calendar,
  Clock,
  User,
  Sparkles,
  CheckCircle2,
  Lock,
  Sliders,
  ExternalLink,
  Share2,
  FileCheck
} from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { useCertificates, useProfile, useModules, useLearningPath } from "@/hooks/use-platform";
import { formatDate } from "@/lib/platform";
import {
  ModuleCertificateData,
  FinalCertificateData,
  AnyCertificateData,
  MOCK_MODULE_CERTIFICATES,
  MOCK_FINAL_CERTIFICATE
} from "@/components/certificates/types";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";

export const Route = createFileRoute("/_authenticated/certificados")({
  head: () => ({
    meta: [
      { title: "Certificados — S.O.S Saber" },
      { name: "description", content: "Emita, visualize e compartilhe seus certificados de primeiros socorros." },
      { property: "og:title", content: "Certificados — S.O.S Saber" },
      { property: "og:description", content: "Certificados oficiais de conclusão de módulos e formação continuada." },
    ],
  }),
  component: CertificadosPage,
});

export function CertificadosPage() {
  const { user } = useAuth();
  const { data: realCertificates, isLoading: certsLoading } = useCertificates();
  const { data: profile } = useProfile();
  const { data: modules } = useModules();
  const { states } = useLearningPath();

  // Active Tab
  const [activeTab, setActiveTab] = useState<"modules" | "final">("modules");

  // Modal preview state
  const [selectedCert, setSelectedCert] = useState<AnyCertificateData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Showcase / Demonstration Testing Controls
  const [showDemoTools, setShowDemoTools] = useState(false);
  const [demoUseMock, setDemoUseMock] = useState(false);
  const [demoLongName, setDemoLongName] = useState(false);
  const [demoIncludePhoto, setDemoIncludePhoto] = useState(true);

  const studentName = demoLongName
    ? "Victor Manoel de Oliveira Santos Albuquerque"
    : (profile?.full_name ?? user?.email?.split("@")[0] ?? "Victor Manoel");

  const studentPhoto = demoIncludePhoto
    ? (profile?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80")
    : null;

  // Process module certificates data
  const moduleCertificatesList: ModuleCertificateData[] = useMemo(() => {
    if (demoUseMock) {
      return MOCK_MODULE_CERTIFICATES.map((c) => ({
        ...c,
        studentName,
        studentPhoto
      }));
    }

    if (!realCertificates || realCertificates.length === 0) {
      // Return sample representation when user has no real certificates yet
      return MOCK_MODULE_CERTIFICATES.map((c) => ({
        ...c,
        studentName,
        studentPhoto
      }));
    }

    return realCertificates.map((cert) => {
      const module = modules?.find((m) => m.id === cert.module_id);
      return {
        id: cert.id,
        kind: "module" as const,
        studentName,
        studentPhoto,
        moduleName: module?.title || "Módulo de Primeiros Socorros",
        score: Number(cert.score) || 90,
        moduleTime: `${Number(cert.hours) || 4}h`,
        completionDate: formatDate(cert.issued_at),
        certificateCode: cert.code || `SOS-2026-M01-${cert.id.substring(0, 6).toUpperCase()}`,
        verificationUrl: `${window.location.origin}/certificados/validar/${cert.code || cert.id}`,
        status: "CERTIFICATE_AVAILABLE" as const,
        moduleId: cert.module_id || undefined,
        moduleSlug: module?.slug
      };
    });
  }, [demoUseMock, realCertificates, modules, studentName, studentPhoto]);

  // Process final certificate status
  const totalCompletedModules = states?.filter((s) => s.passed).length ?? 0;
  const totalModulesCount = modules?.length ?? 8;
  const isFinalUnlocked = totalCompletedModules >= totalModulesCount && totalModulesCount > 0;

  const finalCertificateData: FinalCertificateData = useMemo(() => {
    return {
      id: "final-cert",
      kind: "final",
      studentName,
      studentPhoto,
      completedModules: totalCompletedModules || 8,
      totalModules: totalModulesCount || 8,
      averageScore: 94,
      totalTime: "32h 45min",
      completionDate: formatDate(new Date().toISOString()),
      certificateCode: "SOS-2026-FINAL-88A31C",
      verificationUrl: `${typeof window !== "undefined" ? window.location.origin : "https://sos-saber.app"}/certificados/validar/SOS-2026-FINAL-88A31C`,
      status: isFinalUnlocked || demoUseMock ? "CERTIFICATE_AVAILABLE" : "CERTIFICATE_PENDING"
    };
  }, [studentName, studentPhoto, totalCompletedModules, totalModulesCount, isFinalUnlocked, demoUseMock]);

  const handleOpenPreview = (cert: AnyCertificateData) => {
    setSelectedCert(cert);
    setModalOpen(true);
  };

  return (
    <div className="space-y-8">
      {/* Header and Live Testing Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Seus Certificados"
          description="Acesse, visualize e faça o download dos certificados oficiais dos módulos concluídos e da sua formação."
        />

        {/* Demo / Edge-cases tools trigger */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDemoTools((prev) => !prev)}
          className={`rounded-full text-xs font-semibold gap-1.5 shrink-0 self-start sm:self-auto ${
            showDemoTools ? "bg-primary/10 border-primary/30 text-primary" : "border-border"
          }`}
        >
          <Sliders className="size-3.5" />
          {showDemoTools ? "Ocultar Laboratório de Testes" : "Laboratório de Teste Visual"}
        </Button>
      </div>

      {/* Interactive Demonstration Panel */}
      {showDemoTools && (
        <div className="p-5 rounded-3xl border border-primary/20 bg-primary/5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h4 className="font-extrabold text-sm text-foreground">
                Laboratório de Teste de Design & Responsividade
              </h4>
            </div>
            <span className="text-[10px] uppercase font-mono font-bold bg-primary/20 text-primary px-2 py-0.5 rounded-full">
              Ambiente de Demonstração
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Alterne os parâmetros abaixo para verificar como o design e a tipografia dos certificados se comportam sob diferentes nomes, fotos e estados.
          </p>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={demoUseMock}
                onChange={(e) => setDemoUseMock(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-4"
              />
              Utilizar Dados Fictícios de Demonstração
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={demoLongName}
                onChange={(e) => setDemoLongName(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-4"
              />
              Testar Nome Longo de Aluno
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={demoIncludePhoto}
                onChange={(e) => setDemoIncludePhoto(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-4"
              />
              Incluir Fotografia (vs. Monograma Fallback)
            </label>
          </div>
        </div>
      )}

      {/* Tabs Navigation: Modules vs Final */}
      <div className="flex border-b border-border gap-2">
        <button
          onClick={() => setActiveTab("modules")}
          className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "modules"
              ? "border-[#E53935] text-[#E53935]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Award className="size-4" />
          Certificados de Módulos ({moduleCertificatesList.length})
        </button>

        <button
          onClick={() => setActiveTab("final")}
          className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "final"
              ? "border-[#E53935] text-[#E53935]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="size-4" />
          Certificado Final da Formação
        </button>
      </div>

      {/* TAB 1: MODULE CERTIFICATES */}
      {activeTab === "modules" && (
        <div className="space-y-6">
          {certsLoading ? (
            <div className="flex h-48 items-center justify-center">
              <p className="text-muted-foreground text-sm">Carregando certificados...</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {moduleCertificatesList.map((cert) => (
                <div
                  key={cert.id}
                  className="soft-card border border-border bg-card/60 backdrop-blur-md rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="h-1.5 w-full bg-gradient-to-r from-[#E53935] via-[#E53935]/40 to-stone-800" />

                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <span className="text-[10px] font-bold text-[#E53935] uppercase tracking-[0.15em] flex items-center gap-1">
                          <CheckCircle2 className="size-3" /> Certificado de Módulo
                        </span>
                        <h3 className="font-extrabold text-base text-foreground leading-snug truncate">
                          {cert.moduleName}
                        </h3>
                      </div>
                      <div className="size-10 rounded-2xl bg-[#E53935]/10 text-[#E53935] flex items-center justify-center shrink-0">
                        <Award className="size-5" />
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs border-t border-b border-border py-4">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <User className="size-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Aluno</dt>
                          <dd className="font-bold text-foreground truncate">{cert.studentName}</dd>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <Award className="size-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Aproveitamento</dt>
                          <dd className="font-bold text-success truncate">{cert.score}% no simulado</dd>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <Clock className="size-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Carga</dt>
                          <dd className="font-bold text-foreground truncate">{cert.moduleTime}</dd>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Conclusão</dt>
                          <dd className="font-bold text-foreground truncate">{cert.completionDate}</dd>
                        </div>
                      </div>
                    </dl>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                      <span>CÓD: {cert.certificateCode}</span>
                      <span className="text-success font-semibold flex items-center gap-0.5">
                        <ShieldCheck className="size-3.5" /> Autêntico
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-between gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenPreview(cert)}
                      className="rounded-full text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <Eye className="size-3.5" /> Visualizar
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => handleOpenPreview(cert)}
                      className="rounded-full text-xs font-bold gap-1.5 bg-[#E53935] hover:bg-[#E53935]/90 text-white"
                    >
                      <Download className="size-3.5" /> Abrir Certificado
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FINAL TRAINING CERTIFICATE */}
      {activeTab === "final" && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="soft-card border border-border bg-stone-950 text-white rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden space-y-8">
            {/* Background luxury gradient glow */}
            <div className="absolute top-0 right-0 size-96 bg-[#E53935]/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E53935]/20 text-[#E53935] border border-[#E53935]/30 text-xs font-extrabold uppercase tracking-widest">
                  <Sparkles className="size-3.5" /> Certificação Máxima
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Formação Integral em Primeiros Socorros
                </h2>
                <p className="text-xs sm:text-sm text-stone-400 max-w-lg leading-relaxed">
                  Concedido ao aluno que conclui integralmente a grade curricular e todos os 8 módulos de especialização da plataforma.
                </p>
              </div>

              <div className="size-20 rounded-3xl bg-gradient-to-br from-[#E53935] to-stone-900 p-0.5 shadow-xl shrink-0">
                <div className="size-full rounded-[22px] bg-stone-950 flex items-center justify-center text-[#E53935]">
                  <Award className="size-10" />
                </div>
              </div>
            </div>

            {/* Status & Progress Bar */}
            <div className="relative z-10 space-y-3 p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-stone-300">Progresso da Formação</span>
                <span className="text-white font-mono">
                  {totalCompletedModules} de {totalModulesCount} Módulos Concluídos
                </span>
              </div>
              <Progress
                value={Math.round((totalCompletedModules / Math.max(totalModulesCount, 1)) * 100)}
                className="h-2.5 bg-white/10"
              />
            </div>

            {/* Feature details grid */}
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-stone-300">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">Status</span>
                <span className="font-bold text-success flex items-center gap-1">
                  <CheckCircle2 className="size-3.5" /> Disponível
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">Aproveitamento</span>
                <span className="font-bold text-white">94% Média Geral</span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">Carga Total</span>
                <span className="font-bold text-white">32 Horas</span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">Autenticidade</span>
                <span className="font-bold text-white">QR Code & Hash</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10">
              <div className="text-xs text-stone-400">
                Aluno: <strong className="text-white">{studentName}</strong>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Button
                  onClick={() => handleOpenPreview(finalCertificateData)}
                  className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs px-6 py-5 w-full sm:w-auto shadow-lg shadow-[#E53935]/30 gap-2"
                >
                  <Eye className="size-4" /> Visualizar Certificado Final
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Certificate Preview & PDF Export Modal */}
      <CertificatePreviewModal
        certificate={selectedCert}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
