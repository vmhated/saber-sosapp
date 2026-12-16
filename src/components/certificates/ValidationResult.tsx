import type { ReactNode } from "react";
import { Ban, Check, CloudOff, Eye, RotateCw, SearchX } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CertificateValidationResult } from "@/lib/certificates.functions";
import { formatDate } from "@/lib/platform";
import { cn, initialsOf } from "@/lib/utils";
import { certificateFromValidation } from "./types";

interface StatusCardProps {
  icon: ReactNode;
  /** Fill of the icon disc. The title repeats the status, so color is never the only sign. */
  tone: string;
  title: string;
  text: string;
  children?: ReactNode;
}

function StatusCard({ icon, tone, title, text, children }: StatusCardProps) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="flex items-start gap-4 p-5 sm:p-7">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-full [&>svg]:size-5",
            tone,
          )}
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">{title}</h2>
          <p className="mt-1.5 text-pretty leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </div>
      {children && <div className="border-t border-border p-5 sm:p-7">{children}</div>}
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
  /** The lookup itself failed. It says nothing about the certificate. */
  failed: boolean;
  /** Modules in the full course, for the final certificate. */
  totalModules: number;
  onRetry: () => void;
  onOpenCertificate: () => void;
}

export function ValidationResult({
  code,
  result,
  failed,
  totalModules,
  onRetry,
  onOpenCertificate,
}: ValidationResultProps) {
  if (!result && failed) {
    return (
      <StatusCard
        icon={<CloudOff />}
        tone="bg-foreground/10 text-foreground"
        title="Não foi possível consultar agora"
        text="A consulta não chegou a ser feita, então isto não diz nada sobre o certificado. Verifique sua conexão e tente de novo."
      >
        <Button onClick={onRetry} className="w-full sm:w-auto">
          <RotateCw /> Tentar de novo
        </Button>
      </StatusCard>
    );
  }

  if (!result) {
    return (
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <p className="sr-only">Consultando o certificado</p>
        <div className="flex items-center gap-4">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <Skeleton className="h-7 w-52" />
        </div>
        <Skeleton className="mt-6 h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (result.status === "REVOKED") {
    return (
      <StatusCard
        icon={<Ban />}
        tone="bg-primary text-white"
        title="Certificado revogado"
        text="Este certificado foi emitido pelo S.O.S Saber, mas foi cancelado e não vale mais."
      >
        <dl className="grid gap-4 sm:grid-cols-2">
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
      </StatusCard>
    );
  }

  // Same conversion the certificate sheet uses, so both always show the same numbers.
  const certificate = certificateFromValidation(result, code, totalModules);
  if (!certificate) {
    return (
      <StatusCard
        icon={<SearchX />}
        tone="bg-foreground/10 text-foreground"
        title="Certificado não encontrado"
        text="Nenhum certificado do S.O.S Saber tem este código. Compare letra por letra com o documento: 0 e O, ou 8 e B, são fáceis de trocar."
      >
        <dl>
          <Fact label="Código consultado" value={code} />
        </dl>
      </StatusCard>
    );
  }

  const final = certificate.kind === "final";
  return (
    <StatusCard
      icon={<Check strokeWidth={3} />}
      tone="bg-[#15803d] text-white"
      title="Certificado válido"
      text="Emitido pelo S.O.S Saber. Confira se o nome é o da pessoa que apresentou o documento."
    >
      <div className="flex items-center gap-4">
        <Avatar className="size-16 sm:size-20">
          <AvatarImage
            src={certificate.studentPhoto ?? undefined}
            alt={`Foto de ${certificate.studentName}`}
            className="object-cover"
          />
          <AvatarFallback className="bg-accent text-xl font-bold text-accent-foreground">
            {initialsOf(certificate.studentName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="break-words text-xl font-extrabold leading-tight sm:text-2xl">
            {certificate.studentName}
          </p>
          <p className="mt-1 text-pretty text-muted-foreground">
            {final ? "Formação completa em primeiros socorros" : `Módulo ${certificate.moduleName}`}
          </p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
        <Fact
          label={final ? "Média nos simulados" : "Nota no simulado"}
          value={`${final ? certificate.averageScore : certificate.score}%`}
        />
        <Fact
          label="Tempo de estudo"
          value={final ? certificate.totalTime : certificate.moduleTime}
        />
        <Fact
          label="Emitido em"
          value={certificate.completionDate}
          className="col-span-2 sm:col-span-1"
        />
        <Fact
          label="Código"
          value={certificate.certificateCode}
          className="col-span-2 sm:col-span-1"
        />
      </dl>

      <Button onClick={onOpenCertificate} className="mt-6 w-full sm:w-auto">
        <Eye /> Ver certificado completo
      </Button>
    </StatusCard>
  );
}
