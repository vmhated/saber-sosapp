import { Link } from "@tanstack/react-router";
import { Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Certificate } from "@/lib/platform";

type CertificateRow = Certificate & { module_title?: string | null };

function issuedLabel(date: string): string {
  return new Date(date).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ProfileCertificates({
  certificates,
  onOpen,
}: {
  certificates: CertificateRow[];
  onOpen: (certificate: CertificateRow) => void;
}) {
  // The final certificate matters most, so it goes first.
  const ordered = [...certificates].sort(
    (a, b) => Number(b.kind === "final") - Number(a.kind === "final"),
  );

  return (
    <section aria-labelledby="certificados-title" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="certificados-title" className="text-lg font-bold tracking-tight">
          Certificados
        </h2>
        {certificates.length > 0 && (
          <Link
            to="/certificados"
            className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver todos
          </Link>
        )}
      </div>

      {ordered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          O primeiro certificado sai quando você concluir um módulo.{" "}
          <Link to="/modulos" className="font-medium text-primary hover:underline">
            Ir para os módulos
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {ordered.slice(0, 4).map((cert) => (
            <li key={cert.id} className="flex items-center gap-3 px-4 py-3">
              <Award className="size-4 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <p className="truncate text-sm font-semibold">
                    {cert.kind === "final"
                      ? "Formação completa"
                      : cert.module_title || cert.module_name_snapshot || "Módulo"}
                  </p>
                  {cert.status === "demo" && (
                    <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      Demonstração
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Emitido em {issuedLabel(cert.issued_at)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpen(cert)}
                className="shrink-0"
              >
                Ver
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
