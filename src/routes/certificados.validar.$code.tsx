import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Search } from "lucide-react";
import { Logo } from "@/components/AppShell";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";
import { certificateFromValidation } from "@/components/certificates/types";
import { ValidationResult } from "@/components/certificates/ValidationResult";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useModules } from "@/hooks/use-platform";
import { parseCertificateCode } from "@/lib/certificate-code";
import { validateCertificateCode } from "@/lib/certificates.functions";

export const Route = createFileRoute("/certificados/validar/$code")({
  staticData: { sitemap: false },
  head: ({ params }) => {
    const code = parseCertificateCode(params.code);
    return {
      meta: [
        { title: `${code ? `Certificado ${code}` : "Validar certificado"} — S.O.S Saber` },
        {
          name: "description",
          content: "Confira se um certificado do S.O.S Saber é verdadeiro e continua válido.",
        },
        { name: "robots", content: "noindex, nofollow" },
      ],
    };
  },
  component: CertificateValidationPage,
});

function CertificateValidationPage() {
  const code = parseCertificateCode(Route.useParams().code);
  const navigate = useNavigate();
  const validate = useServerFn(validateCertificateCode);

  const [input, setInput] = useState(code);
  const [missing, setMissing] = useState(false);
  const [certificateOpen, setCertificateOpen] = useState(false);

  // The address can change without this page unmounting: a new search, or the back button.
  useEffect(() => {
    setInput(code);
    setMissing(false);
    setCertificateOpen(false);
  }, [code]);

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["validate-certificate", code],
    queryFn: async () => {
      const result = await validate({ data: { code } });
      if (!result?.status) throw new Error("Resposta de validação vazia");
      return result;
    },
    enabled: !!code,
    // Offline, fail and say so instead of waiting for the connection behind a placeholder.
    networkMode: "always",
  });

  const { data: modules } = useModules();
  const totalModules = modules?.length ?? 0;
  const certificate = data ? certificateFromValidation(data, code, totalModules) : null;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = parseCertificateCode(input);
    setMissing(!next);
    if (!next) return;
    setInput(next);
    if (next === code) void refetch();
    else void navigate({ to: "/certificados/validar/$code", params: { code: next } });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <Button asChild variant="ghost" className="px-3">
            <Link to="/">
              <ArrowLeft /> Início
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-8 sm:px-6 sm:pt-14">
        <h1 className="text-balance text-[length:var(--text-fluid-3xl)] font-extrabold leading-tight">
          Validar certificado
        </h1>
        <p className="mt-2 max-w-xl text-pretty leading-relaxed text-muted-foreground">
          Confira se um certificado do S.O.S Saber é verdadeiro e continua válido.
        </p>

        <form onSubmit={onSubmit} className="mt-6 sm:mt-8" noValidate>
          <label htmlFor="codigo" className="text-sm font-semibold">
            Código ou link do certificado
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Input
              id="codigo"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setMissing(false);
              }}
              placeholder="SOS-2026-FINAL-88A31C"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              aria-invalid={missing || undefined}
              aria-describedby="codigo-ajuda"
              className="h-12 bg-card font-semibold placeholder:font-normal sm:h-12 md:text-base"
            />
            <Button type="submit" size="lg" className="h-12 shrink-0 sm:h-12">
              <Search /> Validar
            </Button>
          </div>
          <p
            id="codigo-ajuda"
            className={
              missing
                ? "mt-2 text-sm font-medium text-primary"
                : "mt-2 text-sm text-muted-foreground"
            }
            aria-live="polite"
          >
            {missing
              ? "Digite o código ou cole o link do certificado."
              : "O código fica no certificado, junto do QR Code."}
          </p>
        </form>

        {code && (
          <section
            className="mt-8"
            aria-label="Resultado da consulta"
            aria-live="polite"
            aria-busy={isFetching}
          >
            <ValidationResult
              code={code}
              result={data}
              failed={isError && !isFetching}
              totalModules={totalModules}
              onRetry={() => void refetch()}
              onOpenCertificate={() => setCertificateOpen(true)}
            />
          </section>
        )}
      </main>

      <CertificatePreviewModal
        certificate={certificate}
        open={certificateOpen}
        onOpenChange={setCertificateOpen}
      />
    </div>
  );
}
