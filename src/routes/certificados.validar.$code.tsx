import { useEffect, useState, type FormEvent } from "react";
import {
  createFileRoute,
  Link,
  useCanGoBack,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Search } from "lucide-react";
import { Logo } from "@/components/AppShell";
import { CertificatePreviewModal } from "@/components/certificates/CertificatePreviewModal";
import { CertificateSheet } from "@/components/certificates/CertificateSheet";
import {
  certificateFromValidation,
  type AnyCertificateData,
} from "@/components/certificates/types";
import { ValidationBand } from "@/components/certificates/ValidationBand";
import {
  DISPLAY_FONT,
  ValidationResult,
  validationStatus,
} from "@/components/certificates/ValidationResult";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useModules } from "@/hooks/use-platform";
import { parseCertificateCode } from "@/lib/certificate-code";
import { validateCertificateCode } from "@/lib/certificates.functions";
import { cn } from "@/lib/utils";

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

/**
 * Back to wherever the visitor came from. A QR code or a new tab has nowhere to go back to: students
 * then get their certificates, and everyone else the site, each under its own name.
 */
function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { user } = useAuth();
  // The server knows neither the history nor the session, so both wait for the first client render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (mounted && canGoBack) {
    return (
      <Button variant="ghost" className="px-3" onClick={() => router.history.back()}>
        <ArrowLeft /> Voltar
      </Button>
    );
  }
  return (
    <Button asChild variant="ghost" className="px-3">
      {mounted && user ? (
        <Link to="/certificados">
          <ArrowLeft /> Meus certificados
        </Link>
      ) : (
        <Link to="/">Conhecer o site</Link>
      )}
    </Button>
  );
}

const EXAMPLE_CODE = "SOS-2026-M4F2A1C";

const EXAMPLE: AnyCertificateData = {
  id: "exemplo",
  kind: "module",
  studentName: "Nome do aluno",
  studentPhoto: null,
  moduleName: "Suporte Básico de Vida",
  score: 92,
  moduleTime: "45min",
  completionDate: "12 de agosto de 2026",
  certificateCode: EXAMPLE_CODE,
  verificationUrl: `https://saber-sosapp.lovable.app/certificados/validar/${EXAMPLE_CODE}`,
};

const CONFIRMS = [
  { title: "Quem recebeu", text: "Nome e foto do aluno." },
  { title: "O que concluiu", text: "Módulo ou formação, nota e tempo de estudo." },
  { title: "Se ainda vale", text: "Um certificado revogado aparece com a data e o motivo." },
];

/** Before the first lookup: where to find the code, on a real corner of the certificate. */
function WhereIsTheCode() {
  return (
    <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_60px_-28px_rgb(60_8_6/0.45)] lg:grid-cols-2">
      <div className="relative h-52 overflow-hidden bg-white sm:h-64 lg:h-auto" aria-hidden>
        <div className="absolute bottom-0 right-0 origin-bottom-right scale-[0.85] [mask-image:linear-gradient(to_top,black_200px,transparent_265px)] sm:scale-100">
          <CertificateSheet data={EXAMPLE} animate={false} />
        </div>
      </div>
      <div className="p-5 sm:p-8">
        <h2 className={cn(DISPLAY_FONT, "text-2xl font-bold leading-tight tracking-tight")}>
          O código fica ao lado do QR Code
        </h2>
        <p className="mt-2 text-pretty leading-relaxed text-muted-foreground">
          Digite o código que está no canto do certificado ou aponte a câmera do celular para o QR
          Code. A consulta mostra:
        </p>
        <dl className="mt-5 space-y-3">
          {CONFIRMS.map((item) => (
            <div key={item.title} className="sm:grid sm:grid-cols-[9rem_1fr] sm:gap-4">
              <dt className="font-bold">{item.title}</dt>
              <dd className="text-pretty text-muted-foreground">{item.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function CertificateValidationPage() {
  const code = parseCertificateCode(Route.useParams().code);
  const navigate = useNavigate();
  const validate = useServerFn(validateCertificateCode);

  const [input, setInput] = useState(code);
  const [missing, setMissing] = useState(false);
  const [certificateOpen, setCertificateOpen] = useState(false);

  // The address can change without this page unmounting.
  useEffect(() => {
    setInput(code);
    setMissing(false);
    setCertificateOpen(false);
  }, [code]);

  const { data, isError, isFetching, refetch, dataUpdatedAt } = useQuery({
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
  const failed = isError && !isFetching;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = parseCertificateCode(input);
    setMissing(!next);
    if (!next) return;
    setInput(next);
    if (next === code) {
      void refetch();
      return;
    }
    // Replaces the entry, so "Voltar" leaves the page instead of replaying every code checked.
    void navigate({ to: "/certificados/validar/$code", params: { code: next }, replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Logo />
          <BackButton />
        </div>
      </header>

      <main className="pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <ValidationBand status={validationStatus(code, data, failed)}>
          <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <h1
              className={cn(
                DISPLAY_FONT,
                "text-balance text-[clamp(2.25rem,8vw,4rem)] font-bold leading-[0.98] tracking-tight",
              )}
            >
              Este certificado é verdadeiro?
            </h1>
            <form onSubmit={onSubmit} noValidate>
              <label htmlFor="codigo" className="font-semibold">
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
                  className="h-14 border-transparent bg-white px-5 text-lg font-bold text-[#1b1f27] placeholder:font-normal placeholder:text-[#5a6170] focus-visible:ring-4 focus-visible:ring-white/50 sm:h-14 md:text-lg"
                />
                <Button
                  type="submit"
                  size="lg"
                  className="h-14 shrink-0 bg-[#1b1f27] text-white hover:bg-black focus-visible:ring-white sm:h-14"
                >
                  <Search /> Validar
                </Button>
              </div>
              <p
                id="codigo-ajuda"
                className={cn("mt-2.5 text-sm", missing ? "font-bold" : "text-white/90")}
                aria-live="polite"
              >
                {missing
                  ? "Digite o código ou cole o link do certificado."
                  : "Consulta gratuita e aberta a qualquer pessoa."}
              </p>
            </form>
          </div>
        </ValidationBand>

        <section
          className="relative mx-auto -mt-20 max-w-6xl px-4 sm:px-6"
          aria-label={code ? "Resultado da consulta" : "Como consultar"}
          aria-live="polite"
          aria-busy={isFetching}
        >
          {code ? (
            <ValidationResult
              code={code}
              result={data}
              failed={failed}
              totalModules={totalModules}
              checkedAt={dataUpdatedAt}
              onRetry={() => void refetch()}
              onOpenCertificate={() => setCertificateOpen(true)}
            />
          ) : (
            <WhereIsTheCode />
          )}
        </section>
      </main>

      <CertificatePreviewModal
        certificate={certificate}
        open={certificateOpen}
        onOpenChange={setCertificateOpen}
      />
    </div>
  );
}
