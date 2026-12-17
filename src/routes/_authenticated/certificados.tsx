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
  AlertCircle,
  ChevronRight,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useCertificates, useProfile, useModules } from "@/hooks/use-platform";
import {
  AnyCertificateData,
  certificateFromRow,
  formatStudyTime,
  isIssuedCertificate,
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

  const hasFullName = !!profile?.full_name?.trim();
  const studentName = profile?.full_name?.trim() || "Seu nome";

  // O nome impresso vem do perfil no momento da emissão: sem ele o certificado sairia genérico.
  function ensureNameBeforeIssue(): boolean {
    if (hasFullName) return true;
    toast.error("Preencha seu nome completo no perfil antes de emitir o certificado.", {
      action: { label: "Abrir perfil", onClick: () => (window.location.href = "/perfil") },
    });
    return false;
  }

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

  const totalModules = finalEligibility?.total_required_modules || modules?.length || 0;
  const certCtx = { profile, modules, totalModules };

  // Handle Issue Module Certificate
  async function handleIssueModuleCertificate(moduleId: string) {
    if (!ensureNameBeforeIssue()) return;
    setIssuingModuleId(moduleId);
    try {
      const res = await issueModuleCertFn({ data: { moduleId } });
      toast.success("Certificado de Módulo emitido com sucesso!");
      await qc.invalidateQueries({ queryKey: ["certificates"] });
      await qc.invalidateQueries({ queryKey: ["modules-eligibility"] });
      await qc.invalidateQueries({ queryKey: ["final-eligibility"] });

      if (res.certificate) {
        setSelectedCert(certificateFromRow(res.certificate, certCtx));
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
    if (!ensureNameBeforeIssue()) return;
    setIsIssuingFinal(true);
    try {
      const res = await issueFinalCertFn();
      toast.success("Parabéns! Certificado Final da Formação emitido com sucesso!");
      await qc.invalidateQueries({ queryKey: ["certificates"] });
      await qc.invalidateQueries({ queryKey: ["final-eligibility"] });

      if (res.certificate) {
        setSelectedCert(certificateFromRow(res.certificate, certCtx));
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
    (c) => c.kind === "final" && isIssuedCertificate(c),
  );

  const finalCertificateData: AnyCertificateData | null = useMemo(
    () => (issuedFinalCert ? certificateFromRow(issuedFinalCert, certCtx) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [issuedFinalCert, profile, modules, totalModules],
  );

  return (
    <div className="stack-page">
      {/* Header */}
      <PageHeader
        title="Seus certificados"
        description="Veja o que falta e emita seus certificados, com autenticidade verificável."
      />

      {/* Tabs Navigation: Modules vs Final */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("modules")}
          className={`-mb-px flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:bg-muted sm:flex-none sm:px-5 ${
            activeTab === "modules"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Award className="size-4 shrink-0" aria-hidden />
          Módulos
        </button>

        <button
          onClick={() => setActiveTab("final")}
          className={`-mb-px flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:bg-muted sm:flex-none sm:px-5 ${
            activeTab === "final"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="hidden size-4 shrink-0 sm:block" aria-hidden />
          <span className="whitespace-nowrap">Formação completa</span>
        </button>
      </div>

      {/* TAB 1: MODULE CERTIFICATES */}
      {activeTab === "modules" && (
        <div className="space-y-6">
          {eligibilityError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              Não foi possível verificar os requisitos dos certificados agora. Tente recarregar a
              página.
            </div>
          )}
          {certsLoading || !modules ? (
            <div className="grid gap-4 md:grid-cols-2" role="status">
              <span className="sr-only">Carregando certificados</span>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-64 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {modules.map((module) => {
                const issuedCert = realCertificates?.find(
                  (c) => c.module_id === module.id && c.kind === "module" && isIssuedCertificate(c),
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
                const certDataIfIssued = issuedCert
                  ? certificateFromRow(issuedCert, certCtx)
                  : null;

                return (
                  <div
                    key={module.id}
                    className="soft-card flex flex-col overflow-hidden"
                  >
                    <div
                      className={`h-1.5 w-full ${
                        isIssued
                          ? "bg-success"
                          : isEligible
                            ? "bg-primary"
                            : "bg-muted"
                      }`}
                    />

                    <div className="card-pad flex-1 space-y-4">
                      {/* Top Title Bar */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span className="text-sm text-muted-foreground">
                            Módulo {module.order_index}
                          </span>
                          <h3 className="text-lg font-bold leading-snug text-foreground">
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
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm border-t border-b border-border py-4">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <User className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Aluno
                              </dt>
                              <dd className="font-bold text-foreground break-words">
                                {issuedCert.user_name_snapshot || studentName}
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-start gap-1.5 min-w-0">
                            <Award className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Aproveitamento
                              </dt>
                              <dd className="font-bold text-emerald-600">
                                {issuedCert.score}% no simulado
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-start gap-1.5 min-w-0">
                            <Clock className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Estudo
                              </dt>
                              <dd className="font-bold text-foreground break-words">
                                {formatStudyTime(issuedCert.study_time_seconds || 0)}
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-start gap-1.5 min-w-0">
                            <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Emissão
                              </dt>
                              <dd className="font-bold text-foreground">
                                {new Date(issuedCert.issued_at).toLocaleDateString("pt-BR")}
                              </dd>
                            </div>
                          </div>
                        </dl>
                      ) : eligibility ? (
                        <div className="space-y-3 border-t border-b border-border py-4">
                          {completionPercentage > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm font-semibold">
                              <span className="text-muted-foreground">Progresso do módulo</span>
                              <span className="tabular-nums text-foreground">
                                {completionPercentage}%
                              </span>
                            </div>
                            <Progress value={completionPercentage} className="h-2" />
                          </div>
                          )}

                          <div className="flex flex-wrap gap-2 text-xs">
                            {studyTimeSeconds > 0 && (
                              <span className="flex items-center gap-1 font-semibold text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-md">
                                <Clock className="size-3 text-primary" />
                                Tempo registrado:{" "}
                                <strong>{formatStudyTime(studyTimeSeconds)}</strong>
                              </span>
                            )}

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
                              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm leading-relaxed text-amber-800 dark:text-amber-200 space-y-1">
                                <span className="flex items-center gap-1.5 font-semibold">
                                  <AlertCircle className="size-3.5" /> O que falta
                                </span>
                                <ul className="list-disc space-y-0.5 pl-5">
                                  {eligibility.missing_requirements.map((req, idx) => (
                                    <li key={idx}>{req}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                        </div>
                      ) : null}

                      {/* Footer Code or Status Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {isIssued ? (
                          <>
                            <span className="break-all font-mono">{issuedCert.code}</span>
                            <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                              <ShieldCheck className="size-3.5" /> Emitido
                            </span>
                          </>
                        ) : isEligible ? (
                          <span className="text-primary font-bold flex items-center gap-1">
                            <Sparkles className="size-3.5" /> Pronto para emitir
                          </span>
                        ) : (
                          <span>
                            Ainda bloqueado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="flex items-center gap-2 border-t border-border p-3 sm:p-4">
                      {isIssued ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => certDataIfIssued && handleOpenPreview(certDataIfIssued)}
                            className="flex-1"
                          >
                            <Eye className="size-3.5" /> Visualizar
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => certDataIfIssued && handleOpenPreview(certDataIfIssued)}
                            className="flex-1"
                          >
                            <Download className="size-3.5" /> Baixar
                          </Button>
                        </>
                      ) : isEligible ? (
                        <Button
                          size="sm"
                          loading={issuingModuleId === module.id}
                          loadingText="Emitindo..."
                          onClick={() => handleIssueModuleCertificate(module.id)}
                          className="w-full"
                        >
                          <Award className="size-4" /> Emitir certificado
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="w-full"
                        >
                          <Link to="/modulos/$slug" params={{ slug: module.slug }}>
                            <span>{completionPercentage > 0 ? "Continuar módulo" : "Ver módulo"}</span>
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
          <div className="relative space-y-6 overflow-hidden rounded-3xl border border-border bg-stone-950 p-5 text-white sm:space-y-8 sm:p-10">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <h2 className="text-balance text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                  Formação integral em primeiros socorros
                </h2>
                <p className="max-w-lg text-pretty leading-relaxed text-stone-300">
                  Concedido ao aluno que conclui integralmente a grade curricular e todos os módulos
                  obrigatórios da plataforma.
                </p>
              </div>

              <div className="hidden size-16 shrink-0 sm:block">
                <div className="grid size-full place-items-center rounded-2xl bg-primary text-white">
                  <Award className="size-8" />
                </div>
              </div>
            </div>

            {/* Status & Progress Bar */}
            <div className="relative z-10 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold">
                <span className="text-stone-300">Progresso da formação</span>
                <span className="tabular-nums text-white">
                  {finalEligibility?.completed_modules || 0} de{" "}
                  {finalEligibility?.total_required_modules || modules?.length || 0} módulos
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
            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-5 border-y border-white/10 py-5 text-sm text-stone-300">
              <div className="space-y-1">
                <span className="block text-xs text-stone-400">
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
                      <Lock className="size-3.5" /> Em progresso
                    </span>
                  )}
                </span>
              </div>

              <div className="space-y-1">
                <span className="block text-xs text-stone-400">
                  Aproveitamento
                </span>
                <span className="font-bold text-white">
                  {issuedFinalCert
                    ? `${issuedFinalCert.score}%`
                    : `${finalEligibility?.overall_score_percentage || 0}%`}
                </span>
              </div>

              <div className="space-y-1">
                <span className="block text-xs text-stone-400">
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

              <div className="space-y-1">
                <span className="block text-xs text-stone-400">
                  Autenticidade
                </span>
                <span className="font-bold text-white">Código e QR Code</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm text-stone-400">
                Aluno: <strong className="text-white">{studentName}</strong>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {issuedFinalCert && finalCertificateData ? (
                  <Button
                    onClick={() => handleOpenPreview(finalCertificateData)}
                    className="w-full sm:w-auto"
                  >
                    <Eye className="size-4" /> Ver certificado final
                  </Button>
                ) : finalEligibility?.eligible ? (
                  <Button
                    loading={isIssuingFinal}
                    loadingText="Emitindo..."
                    onClick={handleIssueFinalCertificate}
                    className="w-full sm:w-auto"
                  >
                    <Sparkles className="size-4" /> Emitir certificado final
                  </Button>
                ) : (
                  <Button
                    disabled
                    variant="outline"
                    className="h-auto min-h-11 w-full whitespace-normal border-white/20 bg-transparent leading-tight text-stone-200 sm:w-auto"
                  >
                    <Lock /> Conclua os módulos para desbloquear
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
