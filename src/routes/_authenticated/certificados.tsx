import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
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
  Share2,
  FileCheck,
  Loader2,
  AlertCircle,
  ChevronRight,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { useCertificates, useProfile, useModules } from "@/hooks/use-platform";
import { formatDate } from "@/lib/platform";
import {
  ModuleCertificateData,
  FinalCertificateData,
  AnyCertificateData,
} from "@/components/certificates/types";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";
import {
  getMyModulesCertificateEligibility,
  getMyFinalCertificateEligibility,
  requestIssueCertificate,
  requestIssueFinalCertificate,
  EligibilityResult,
  FinalEligibilityResult,
} from "@/lib/certificates.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/certificados")({
  head: () => ({
    meta: [
      { title: "Certificados — S.O.S Saber" },
      {
        name: "description",
        content:
          "Emita, visualize e compartilhe seus certificados oficiais baseados no seu progresso real.",
      },
      { property: "og:title", content: "Certificados — S.O.S Saber" },
      {
        property: "og:description",
        content: "Certificados oficiais de conclusão de módulos e formação continuada.",
      },
    ],
  }),
  component: CertificadosPage,
});

function formatStudyTime(seconds: number): string {
  if (!seconds || seconds <= 0) return "0min";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? `${minutes}min` : ""}`.trim();
  }
  return `${minutes}min`;
}

function CertificadosPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: realCertificates, isLoading: certsLoading } = useCertificates();
  const { data: profile } = useProfile();
  const { data: modules } = useModules();

  // Server functions
  const checkEligibilityFn = useServerFn(getMyModulesCertificateEligibility);
  const checkFinalEligibilityFn = useServerFn(getMyFinalCertificateEligibility);
  const issueModuleCertFn = useServerFn(requestIssueCertificate);
  const issueFinalCertFn = useServerFn(requestIssueFinalCertificate);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"modules" | "final">("modules");

  // Issuing Loading States
  const [issuingModuleId, setIssuingModuleId] = useState<string | null>(null);
  const [isIssuingFinal, setIsIssuingFinal] = useState(false);

  // Modal preview state
  const [selectedCert, setSelectedCert] = useState<AnyCertificateData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const studentName = profile?.full_name || user?.email?.split("@")[0] || "Aluno S.O.S Saber";
  const studentPhoto = profile?.avatar_url || null;

  // Elegibilidade calculada no servidor para o aluno do token (uma única chamada)
  const { data: moduleEligibilities, isError: eligibilityError } = useQuery<
    Record<string, EligibilityResult>
  >({
    queryKey: ["modules-eligibility", user?.id],
    queryFn: () => checkEligibilityFn(),
    enabled: !!user?.id,
  });

  const { data: finalEligibility } = useQuery<FinalEligibilityResult | null>({
    queryKey: ["final-eligibility", user?.id],
    queryFn: () => checkFinalEligibilityFn(),
    enabled: !!user?.id,
  });

  // Handle Issue Module Certificate
  async function handleIssueModuleCertificate(moduleId: string) {
    setIssuingModuleId(moduleId);
    try {
      const res = await issueModuleCertFn({ data: { moduleId } });
      toast.success("Certificado de Módulo emitido com sucesso!");
      await qc.invalidateQueries({ queryKey: ["certificates"] });
      await qc.invalidateQueries({ queryKey: ["modules-eligibility"] });
      await qc.invalidateQueries({ queryKey: ["final-eligibility"] });

      if (res.certificate) {
        const module = modules?.find((m) => m.id === moduleId);
        const certData: ModuleCertificateData = {
          id: res.certificate.id,
          kind: "module",
          studentName: res.certificate.user_name_snapshot || studentName,
          studentPhoto: res.certificate.user_photo_snapshot || studentPhoto,
          moduleName: res.certificate.module_name_snapshot || module?.title || "Módulo Educacional",
          score: res.certificate.score,
          moduleTime: formatStudyTime(res.certificate.study_time_seconds || 0),
          completionDate: formatDate(res.certificate.issued_at),
          certificateCode: res.certificate.code,
          verificationUrl: `${window.location.origin}/certificados/validar/${res.certificate.code}`,
          status: "CERTIFICATE_AVAILABLE",
          moduleId: res.certificate.module_id,
          moduleSlug: module?.slug,
        };
        setSelectedCert(certData);
        setModalOpen(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Não foi possível emitir o certificado.");
    } finally {
      setIssuingModuleId(null);
    }
  }

  // Handle Issue Final Certificate
  async function handleIssueFinalCertificate() {
    setIsIssuingFinal(true);
    try {
      const res = await issueFinalCertFn();
      toast.success("Parabéns! Certificado Final da Formação emitido com sucesso!");
      await qc.invalidateQueries({ queryKey: ["certificates"] });
      await qc.invalidateQueries({ queryKey: ["final-eligibility"] });

      if (res.certificate) {
        const certData: FinalCertificateData = {
          id: res.certificate.id,
          kind: "final",
          studentName: res.certificate.user_name_snapshot || studentName,
          studentPhoto: res.certificate.user_photo_snapshot || studentPhoto,
          completedModules: finalEligibility?.total_required_modules || modules?.length || 8,
          totalModules: finalEligibility?.total_required_modules || modules?.length || 8,
          averageScore: res.certificate.score,
          totalTime: formatStudyTime(res.certificate.study_time_seconds || 0),
          completionDate: formatDate(res.certificate.issued_at),
          certificateCode: res.certificate.code,
          verificationUrl: `${window.location.origin}/certificados/validar/${res.certificate.code}`,
          status: "CERTIFICATE_AVAILABLE",
        };
        setSelectedCert(certData);
        setModalOpen(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Não foi possível emitir o Certificado Final.");
    } finally {
      setIsIssuingFinal(false);
    }
  }

  const handleOpenPreview = (certData: AnyCertificateData) => {
    setSelectedCert(certData);
    setModalOpen(true);
  };

  // Find issued final certificate from DB
  const issuedFinalCert = realCertificates?.find(
    (c) => c.kind === "final" && c.status === "active",
  );

  const finalCertificateData: FinalCertificateData | null = useMemo(() => {
    if (issuedFinalCert) {
      return {
        id: issuedFinalCert.id,
        kind: "final",
        studentName: issuedFinalCert.user_name_snapshot || studentName,
        studentPhoto: issuedFinalCert.user_photo_snapshot || studentPhoto,
        completedModules: finalEligibility?.total_required_modules || modules?.length || 8,
        totalModules: finalEligibility?.total_required_modules || modules?.length || 8,
        averageScore: issuedFinalCert.score,
        totalTime: formatStudyTime(issuedFinalCert.study_time_seconds || 0),
        completionDate: formatDate(issuedFinalCert.issued_at),
        certificateCode: issuedFinalCert.code,
        verificationUrl: `${typeof window !== "undefined" ? window.location.origin : "https://sos-saber.app"}/certificados/validar/${issuedFinalCert.code}`,
        status: "CERTIFICATE_AVAILABLE",
      };
    }
    return null;
  }, [issuedFinalCert, studentName, studentPhoto, finalEligibility, modules]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Seus Certificados Educacionais"
        description="Acompanhe a elegibilidade e emita os certificados oficiais do S.O.S Saber com autenticidade verificável."
      />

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
          Certificados de Módulos ({modules?.length || 0})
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
          {eligibilityError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              Não foi possível verificar os requisitos dos certificados agora. Tente recarregar a
              página.
            </div>
          )}
          {certsLoading || !modules ? (
            <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground text-sm font-semibold">
              <Loader2 className="size-5 animate-spin text-primary" /> Carregando status dos
              certificados...
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {modules.map((module) => {
                const issuedCert = realCertificates?.find(
                  (c) => c.module_id === module.id && c.kind === "module" && c.status === "active",
                );
                const eligibility = moduleEligibilities?.[module.id];
                const statusDetails = eligibility?.status_details;

                const isIssued = !!issuedCert;
                const isEligible = eligibility?.eligible ?? false;
                const hasQuizAttempt = statusDetails?.has_quiz_attempt ?? false;
                const isQuizPassed = statusDetails?.is_quiz_passed ?? false;
                const completionPercentage = statusDetails?.completion_percentage ?? 0;
                const studyTimeSeconds = statusDetails?.study_time_seconds ?? 0;

                // Format certificate data for modal if issued
                const certDataIfIssued: ModuleCertificateData | null = issuedCert
                  ? {
                      id: issuedCert.id,
                      kind: "module",
                      studentName: issuedCert.user_name_snapshot || studentName,
                      studentPhoto: issuedCert.user_photo_snapshot || studentPhoto,
                      moduleName: issuedCert.module_name_snapshot || module.title,
                      score: issuedCert.score,
                      moduleTime: formatStudyTime(issuedCert.study_time_seconds || 0),
                      completionDate: formatDate(issuedCert.issued_at),
                      certificateCode: issuedCert.code,
                      verificationUrl: `${window.location.origin}/certificados/validar/${issuedCert.code}`,
                      status: "CERTIFICATE_AVAILABLE",
                      moduleId: module.id,
                      moduleSlug: module.slug,
                    }
                  : null;

                return (
                  <div
                    key={module.id}
                    className="soft-card border border-border bg-card/60 backdrop-blur-md rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div
                      className={`h-1.5 w-full ${
                        isIssued
                          ? "bg-gradient-to-r from-emerald-500 to-teal-600"
                          : isEligible
                            ? "bg-gradient-to-r from-[#E53935] to-amber-500"
                            : "bg-muted"
                      }`}
                    />

                    <div className="p-6 space-y-4">
                      {/* Top Title Bar */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] font-black uppercase tracking-[0.15em] flex items-center gap-1 text-muted-foreground">
                            Módulo {module.order_index}
                          </span>
                          <h3 className="font-extrabold text-base text-foreground leading-snug truncate">
                            {module.title}
                          </h3>
                        </div>
                        <div
                          className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            isIssued
                              ? "bg-emerald-500/10 text-emerald-600"
                              : isEligible
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isIssued ? (
                            <CheckCircle2 className="size-5" />
                          ) : isEligible ? (
                            <Award className="size-5" />
                          ) : (
                            <Lock className="size-5" />
                          )}
                        </div>
                      </div>

                      {/* State Details Block */}
                      {isIssued ? (
                        <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs border-t border-b border-border py-4">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <User className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">
                                Aluno
                              </dt>
                              <dd className="font-bold text-foreground truncate">
                                {issuedCert.user_name_snapshot || studentName}
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Award className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">
                                Aproveitamento
                              </dt>
                              <dd className="font-bold text-emerald-600 truncate">
                                {issuedCert.score}% no simulado
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Clock className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">
                                Tempo Registrado
                              </dt>
                              <dd className="font-bold text-foreground truncate">
                                {formatStudyTime(issuedCert.study_time_seconds || 0)}
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">
                                Emissão
                              </dt>
                              <dd className="font-bold text-foreground truncate">
                                {formatDate(issuedCert.issued_at)}
                              </dd>
                            </div>
                          </div>
                        </dl>
                      ) : (
                        <div className="space-y-3 border-t border-b border-border py-4">
                          <div className="space-y-1.5">
                            <div className="flex justify-between items-center text-xs font-bold">
                              <span className="text-muted-foreground">Progresso do Módulo</span>
                              <span className="font-mono text-foreground">
                                {completionPercentage}%
                              </span>
                            </div>
                            <Progress value={completionPercentage} className="h-2" />
                          </div>

                          <div className="flex flex-wrap gap-2 text-[11px]">
                            <span className="flex items-center gap-1 font-semibold text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-md">
                              <Clock className="size-3 text-primary" />
                              Tempo registrado: <strong>{formatStudyTime(studyTimeSeconds)}</strong>
                            </span>

                            {hasQuizAttempt ? (
                              <span
                                className={`flex items-center gap-1 font-bold px-2.5 py-1 rounded-md ${
                                  isQuizPassed
                                    ? "bg-emerald-500/10 text-emerald-600"
                                    : "bg-amber-500/10 text-amber-600"
                                }`}
                              >
                                Simulado: {statusDetails?.quiz_score}%{" "}
                                {isQuizPassed
                                  ? "(Aprovado)"
                                  : `(Nota mínima: ${statusDetails?.min_required_score ?? 85}%)`}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 font-medium text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-md">
                                Simulado: Pendente
                              </span>
                            )}
                          </div>

                          {eligibility &&
                            !eligibility.eligible &&
                            eligibility.missing_requirements?.length > 0 && (
                              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 space-y-1">
                                <span className="font-bold block flex items-center gap-1 text-[11px]">
                                  <AlertCircle className="size-3.5" /> Requisitos Pendentes:
                                </span>
                                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                                  {eligibility.missing_requirements.map((req, idx) => (
                                    <li key={idx}>{req}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                        </div>
                      )}

                      {/* Footer Code or Status Badge */}
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                        {isIssued ? (
                          <>
                            <span>CÓD: {issuedCert.code}</span>
                            <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                              <ShieldCheck className="size-3.5" /> Certificado Emitido
                            </span>
                          </>
                        ) : isEligible ? (
                          <span className="text-primary font-bold flex items-center gap-1">
                            <Sparkles className="size-3.5" /> Requisitos Atendidos (Pronto para
                            emissão)
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">
                            Certificado Bloqueado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-between gap-2">
                      {isIssued ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => certDataIfIssued && handleOpenPreview(certDataIfIssued)}
                            className="rounded-full text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="size-3.5" /> Visualizar
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => certDataIfIssued && handleOpenPreview(certDataIfIssued)}
                            className="rounded-full text-xs font-bold gap-1.5 bg-[#E53935] hover:bg-[#E53935]/90 text-white shadow-xs"
                          >
                            <Download className="size-3.5" /> Abrir Certificado
                          </Button>
                        </>
                      ) : isEligible ? (
                        <Button
                          size="sm"
                          loading={issuingModuleId === module.id}
                          loadingText="Emitindo no servidor..."
                          onClick={() => handleIssueModuleCertificate(module.id)}
                          className="rounded-full w-full text-xs font-extrabold gap-2 bg-[#E53935] hover:bg-[#E53935]/90 text-white shadow-md"
                        >
                          <Award className="size-4" /> Emitir Certificado do Módulo
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="rounded-full w-full text-xs font-bold justify-between border-border shadow-none"
                        >
                          <Link to="/modulos/$slug" params={{ slug: module.slug }}>
                            <span>Continuar Estudos no Módulo</span>
                            <ChevronRight className="size-4" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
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
                  Concedido ao aluno que conclui integralmente a grade curricular e todos os módulos
                  obrigatórios da plataforma.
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
                  {finalEligibility?.completed_modules || 0} de{" "}
                  {finalEligibility?.total_required_modules || modules?.length || 0} Módulos
                  Concluídos
                </span>
              </div>
              <Progress
                value={
                  finalEligibility?.total_required_modules
                    ? Math.round(
                        (finalEligibility.completed_modules /
                          finalEligibility.total_required_modules) *
                          100,
                      )
                    : 0
                }
                className="h-2.5 bg-white/10"
              />
            </div>

            {/* Feature details grid */}
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-stone-300">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">
                  Status
                </span>
                <span className="font-bold flex items-center gap-1 text-white">
                  {issuedFinalCert ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="size-3.5" /> Emitido
                    </span>
                  ) : finalEligibility?.eligible ? (
                    <span className="text-amber-400 flex items-center gap-1">
                      <Sparkles className="size-3.5" /> Elegível
                    </span>
                  ) : (
                    <span className="text-stone-400 flex items-center gap-1">
                      <Lock className="size-3.5" /> Em Progresso
                    </span>
                  )}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">
                  Aproveitamento
                </span>
                <span className="font-bold text-white">
                  {issuedFinalCert
                    ? `${issuedFinalCert.score}% Geral`
                    : `${finalEligibility?.overall_score_percentage || 0}% Geral`}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">
                  Tempo Registrado
                </span>
                <span className="font-bold text-white">
                  {formatStudyTime(
                    issuedFinalCert?.study_time_seconds ||
                      finalEligibility?.total_study_time_seconds ||
                      0,
                  )}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">
                  Autenticidade
                </span>
                <span className="font-bold text-white">Código & QR Code</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10">
              <div className="text-xs text-stone-400">
                Aluno: <strong className="text-white">{studentName}</strong>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {issuedFinalCert && finalCertificateData ? (
                  <Button
                    onClick={() => handleOpenPreview(finalCertificateData)}
                    className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs px-6 py-5 w-full sm:w-auto shadow-lg shadow-[#E53935]/30 gap-2"
                  >
                    <Eye className="size-4" /> Visualizar Certificado Final
                  </Button>
                ) : finalEligibility?.eligible ? (
                  <Button
                    loading={isIssuingFinal}
                    loadingText="Emitindo Certificado Final..."
                    onClick={handleIssueFinalCertificate}
                    className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs px-6 py-5 w-full sm:w-auto shadow-lg shadow-[#E53935]/30 gap-2"
                  >
                    <Sparkles className="size-4" /> Emitir Certificado Final da Formação
                  </Button>
                ) : (
                  <Button
                    disabled
                    variant="outline"
                    className="rounded-full border-white/20 text-stone-400 text-xs font-bold px-6 py-5 w-full sm:w-auto"
                  >
                    <Lock className="size-4 mr-1.5" /> Conclua os módulos pendentes para desbloquear
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Certificate Preview & Export Modal */}
      <CertificatePreviewModal
        certificate={selectedCert}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
