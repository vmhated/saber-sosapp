import type { ReactNode } from "react";
import { Ban, Check, CloudOff, Eye, FlaskConical, RotateCw, SearchX } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CertificateValidationResult } from "@/lib/certificates.functions";
import { formatDate } from "@/lib/platform";
import { cn, initialsOf } from "@/lib/utils";
import { CertificateThumb } from "./CertificateThumb";
import { certificateFromValidation } from "./types";

export type ValidationStatus =
  | "idle"
  | "loading"
  | "failed"
  | "valid"
  | "revoked"
  | "demo"
  | "missing";

/** `failed` means the lookup itself failed. It says nothing about the certificate. */
export function validationStatus(
  code: string,
  result: CertificateValidationResult | undefined,
  failed: boolean,
): ValidationStatus {
  if (!code) return "idle";
  if (!result) return failed ? "failed" : "loading";
  if (result.status === "REVOKED") return "revoked";
  if (result.status === "DEMO") return "demo";
  return result.found && result.status === "ACTIVE" ? "valid" : "missing";
}

/** Same face as the certificate sheet, kept for what the page has to say out loud. */
export const DISPLAY_FONT =
  "[font-family:'Bricolage_Grotesque','Plus_Jakarta_Sans',system-ui,sans-serif]";

/** Scalloped rim of a notary seal. */
const SEAL = Array.from({ length: 72 }, (_, i) => {
  const angle = (i / 72) * 2 * Math.PI;
  const radius = i % 2 ? 46 : 50;
  const x = (50 + radius * Math.cos(angle)).toFixed(2);
  const y = (50 + radius * Math.sin(angle)).toFixed(2);
  return `${i ? "L" : "M"}${x} ${y}`;
}).join("");

function Seal({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={cn("relative grid size-20 shrink-0 place-items-center sm:size-24", tone)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
        <path d={`${SEAL}Z`} fill="currentColor" />
        <circle cx="50" cy="50" r="39" fill="none" stroke="#fff" strokeOpacity="0.55" />
      </svg>
      <span className="relative text-white [&>svg]:size-9 sm:[&>svg]:size-11" aria-hidden>
        {children}
      </span>
    </span>
  );
}

function Verdict({
  seal,
  tone,
  title,
  text,
  children,
}: {
  seal: ReactNode;
  /** Text color, which also fills the seal. The title repeats the status in words. */
  tone: string;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-[0_24px_60px_-28px_rgb(60_8_6/0.45)] sm:p-8">
      <div className="flex items-center gap-4 sm:gap-6">
        <Seal tone={tone}>{seal}</Seal>
        <h2
          className={cn(
            DISPLAY_FONT,
            "text-balance text-[clamp(1.6rem,6vw,2.4rem)] font-bold leading-[1.05] tracking-tight",
          )}
        >
          {title}
        </h2>
      </div>
      <p className="mt-4 max-w-prose text-pretty leading-relaxed text-muted-foreground">{text}</p>
      {children && <div className="mt-6 border-t border-border pt-6">{children}</div>}
    </div>
  );
}

function Fact({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words font-bold">{value}</dd>
    </div>
  );
}

interface ValidationResultProps {
  code: string;
  result: CertificateValidationResult | undefined;
  failed: boolean;
  /** Modules in the full course, for the final certificate. */
  totalModules: number;
  /** When the answer arrived, in milliseconds. */
  checkedAt?: number;
  onRetry: () => void;
  onOpenCertificate: () => void;
}

export function ValidationResult({
  code,
  result,
  failed,
  totalModules,
  checkedAt,
  onRetry,
  onOpenCertificate,
}: ValidationResultProps) {
  const status = validationStatus(code, result, failed);

  if (status === "failed") {
    return (
      <div className="max-w-2xl">
        <Verdict
          seal={<CloudOff />}
          tone="text-zinc-600"
          title="Não foi possível consultar agora"
          text="A consulta não chegou a ser feita, então isto não diz nada sobre o certificado. Verifique sua conexão e tente de novo."
        >
          <Button onClick={onRetry} className="w-full sm:w-auto">
            <RotateCw /> Tentar de novo
          </Button>
        </Verdict>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="max-w-2xl rounded-3xl border border-border bg-card p-5 sm:p-8">
        <p className="sr-only">Consultando o certificado</p>
        <div className="flex items-center gap-4 sm:gap-6">
          <Skeleton className="size-20 shrink-0 rounded-full sm:size-24" />
          <Skeleton className="h-9 w-56 max-w-full" />
        </div>
        <Skeleton className="mt-6 h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (status === "revoked") {
    return (
      <div className="max-w-2xl">
        <Verdict
          seal={<Ban />}
          tone="text-[#b81d17]"
          title="Certificado revogado"
          text="Este certificado foi emitido pelo S.O.S Saber, mas foi cancelado e não vale mais."
        >
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="Código" value={result.code ?? code} />
            <Fact
              label="Revogado em"
              value={result.revoked_at ? formatDate(result.revoked_at) : "Sem registro"}
            />
            <Fact
              label="Motivo"
              value={result.revocation_reason || "Não informado"}
              className="sm:col-span-2"
            />
          </dl>
        </Verdict>
      </div>
    );
  }

  if (status === "demo") {
    return (
      <div className="max-w-2xl">
        <Verdict
          seal={<FlaskConical />}
          tone="text-amber-700"
          title="Certificado de demonstração"
          text="Gerado por uma conta de teste do S.O.S Saber. Não comprova nenhum curso e não tem validade."
        >
          <dl>
            <Fact label="Código" value={result.code ?? code} />
          </dl>
        </Verdict>
      </div>
    );
  }

  // Same conversion the certificate sheet uses, so both always show the same numbers.
  const certificate = certificateFromValidation(result, code, totalModules);
  if (!certificate) {
    return (
      <div className="max-w-2xl">
        <Verdict
          seal={<SearchX />}
          tone="text-zinc-600"
          title="Certificado não encontrado"
          text="Nenhum certificado do S.O.S Saber tem este código. Compare letra por letra com o documento: 0 e O, ou 8 e B, são fáceis de trocar."
        >
          <dl>
            <Fact label="Código consultado" value={code} />
          </dl>
        </Verdict>
      </div>
    );
  }

  const final = certificate.kind === "final";
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
      <Verdict
        seal={<Check strokeWidth={3} />}
        tone="text-[#15803d]"
        title="Certificado válido"
        text="Emitido pelo S.O.S Saber. Confira se o nome e a foto são da pessoa que apresentou o documento."
      >
        <div className="flex items-center gap-4">
          <Avatar className="size-20 ring-2 ring-[#15803d] ring-offset-4 ring-offset-card sm:size-24">
            <AvatarImage
              src={certificate.studentPhoto ?? undefined}
              alt={`Foto de ${certificate.studentName}`}
              className="object-cover"
            />
            <AvatarFallback className="bg-accent text-2xl font-bold text-accent-foreground">
              {initialsOf(certificate.studentName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 pl-1">
            <p
              className={cn(
                DISPLAY_FONT,
                "break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl",
              )}
            >
              {certificate.studentName}
            </p>
            <p className="mt-1 text-pretty text-muted-foreground">
              {final
                ? "Formação completa em primeiros socorros"
                : `Módulo ${certificate.moduleName}`}
            </p>
          </div>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-5">
          <Fact
            label={final ? "Média nos simulados" : "Nota no simulado"}
            value={`${final ? certificate.averageScore : certificate.score}%`}
          />
          <Fact
            label="Tempo de estudo"
            value={final ? certificate.totalTime : certificate.moduleTime}
          />
          <Fact label="Emitido em" value={certificate.completionDate} className="col-span-2" />
          <Fact label="Código" value={certificate.certificateCode} className="col-span-2" />
        </dl>

        <Button onClick={onOpenCertificate} className="mt-7 w-full">
          <Eye /> Ver certificado completo
        </Button>
        {checkedAt ? (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Consultado em{" "}
            {new Date(checkedAt).toLocaleString("pt-BR", {
              dateStyle: "short",
              timeStyle: "short",
            })}
          </p>
        ) : null}
      </Verdict>

      <CertificateThumb certificate={certificate} onOpen={onOpenCertificate} />
    </div>
  );
}
