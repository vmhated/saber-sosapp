import { formatDate, type Certificate } from "@/lib/platform";
import type { CertificateValidationResult } from "@/lib/certificates.functions";

interface BaseCertificateData {
  id: string;
  studentName: string;
  /** URL da foto exibida no certificado (perfil atual ou a registrada na emissão). */
  studentPhoto?: string | null;
  completionDate: string;
  certificateCode: string;
  verificationUrl: string;
  /** Criado no modo de teste do cargo Testador: não tem validade. */
  demo?: boolean;
}

export interface ModuleCertificateData extends BaseCertificateData {
  kind: "module";
  moduleName: string;
  score: number;
  moduleTime: string;
  moduleId?: string | null;
  moduleSlug?: string;
}

export interface FinalCertificateData extends BaseCertificateData {
  kind: "final";
  totalModules: number;
  averageScore: number;
  totalTime: string;
}

export type AnyCertificateData = ModuleCertificateData | FinalCertificateData;

const FALLBACK_NAME = "Aluno S.O.S Saber";

/** "2h 15min", "45min". */
export function formatStudyTime(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.round(seconds ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
  return `${Math.max(minutes, 1)}min`;
}

export function certificateVerificationUrl(code: string): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://saber-sosapp.lovable.app";
  return `${origin}/certificados/validar/${encodeURIComponent(code)}`;
}

/** Emitido e em vigor para quem o vê: ativo ou de demonstração, nunca revogado. */
export function isIssuedCertificate(certificate: { status: string }): boolean {
  return certificate.status === "active" || certificate.status === "demo";
}

interface OwnerContext {
  /** Perfil atual do aluno: a foto mais recente tem prioridade sobre a registrada na emissão. */
  profile?: { full_name?: string | null; avatar_url?: string | null } | null;
  modules?: { id: string; title: string; slug: string }[] | null;
  /** Total de módulos da formação, para o certificado final. */
  totalModules?: number;
}

/**
 * Converte uma linha de `certificates` (vista pelo próprio aluno) no formato do certificado.
 * Nome: o registrado na emissão é o oficial; o perfil só entra se ele estiver vazio.
 * Foto: a do perfil atual, para o aluno sempre se ver como está hoje; a da emissão é o reserva.
 */
export function certificateFromRow(row: Certificate, ctx: OwnerContext = {}): AnyCertificateData {
  const base = {
    id: row.id,
    studentName: row.user_name_snapshot?.trim() || ctx.profile?.full_name?.trim() || FALLBACK_NAME,
    studentPhoto: ctx.profile?.avatar_url || row.user_photo_snapshot || null,
    completionDate: formatDate(row.issued_at),
    certificateCode: row.code,
    verificationUrl: certificateVerificationUrl(row.code),
    demo: row.status === "demo",
  };

  if (row.kind === "final") {
    return {
      ...base,
      kind: "final",
      totalModules: ctx.totalModules ?? ctx.modules?.length ?? 0,
      averageScore: Math.round(row.score),
      totalTime: formatStudyTime(row.study_time_seconds ?? row.hours * 3600),
    };
  }

  const module = ctx.modules?.find((m) => m.id === row.module_id);
  return {
    ...base,
    kind: "module",
    moduleName: row.module_name_snapshot || module?.title || "Módulo S.O.S Saber",
    score: Math.round(row.score),
    moduleTime: formatStudyTime(row.study_time_seconds ?? row.hours * 3600),
    moduleId: row.module_id,
    moduleSlug: module?.slug,
  };
}

/** Certificado montado a partir da validação pública (usa só o que foi registrado na emissão). */
export function certificateFromValidation(
  result: CertificateValidationResult,
  code: string,
  totalModules: number,
): AnyCertificateData | null {
  if (!result.found || result.status !== "ACTIVE") return null;
  const certCode = result.code || code;
  const seconds = result.study_time_seconds ?? (result.hours ?? 0) * 3600;
  const base = {
    id: result.id || certCode,
    studentName: result.student_name?.trim() || FALLBACK_NAME,
    studentPhoto: result.student_photo ?? null,
    completionDate: formatDate(result.issued_at),
    certificateCode: certCode,
    verificationUrl: certificateVerificationUrl(certCode),
  };
  if (result.kind === "final") {
    return {
      ...base,
      kind: "final",
      totalModules,
      averageScore: Math.round(result.score ?? 0),
      totalTime: formatStudyTime(seconds),
    };
  }
  return {
    ...base,
    kind: "module",
    moduleName: result.module_name || "Módulo S.O.S Saber",
    score: Math.round(result.score ?? 0),
    moduleTime: formatStudyTime(seconds),
  };
}
