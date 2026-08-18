import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ShieldCheck,
  Award,
  Calendar,
  Clock,
  User,
  ArrowLeft,
  AlertTriangle,
  FileX,
  Loader2,
  Search,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateCertificateCode, CertificateValidationResult } from "@/lib/certificates.functions";
import { formatDate } from "@/lib/platform";

export const Route = createFileRoute("/certificados/validar/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Validação de Certificado ${params.code} — S.O.S Saber` },
      { name: "description", content: "Verificação pública de autenticidade do certificado educacional S.O.S Saber." },
    ],
  }),
  component: CertificateValidationPage,
});

function CertificateValidationPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const validateCodeFn = useServerFn(validateCertificateCode);

  const [searchInput, setSearchInput] = useState("");

  const isSearchMode = code === "CONSULTA" || code === "index" || code === "buscar";

  const { data: certResult, isLoading } = useQuery<CertificateValidationResult>({
    queryKey: ["validate-certificate", code],
    queryFn: async () => {
      return await validateCodeFn({ data: { code } });
    },
    enabled: !!code && !isSearchMode,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim().toUpperCase();
    if (trimmed) {
      navigate({ to: "/certificados/validar/$code", params: { code: trimmed } });
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden selection:bg-[#E53935] selection:text-white">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 -left-32 size-96 rounded-full bg-[#E53935]/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 size-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-xl space-y-6 relative z-10 animate-in fade-in duration-500">
        {/* Brand logo header */}
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="size-9 rounded-xl bg-[#E53935] flex items-center justify-center text-white font-black text-lg shadow-md group-hover:scale-105 transition-transform">
              +
            </div>
            <span className="font-black text-xl tracking-tight text-white font-sans">
              S.O.S <span className="text-[#E53935]">SABER</span>
            </span>
          </Link>

          <Link
            to="/"
            className="text-xs font-semibold text-stone-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Voltar ao início
          </Link>
        </div>

        {/* Validation Card */}
        <div className="bg-stone-900/90 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6 relative overflow-hidden">
          {isSearchMode ? (
            /* SEARCH FORM MODE */
            <div className="space-y-6">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="size-12 rounded-2xl bg-[#E53935]/20 text-[#E53935] flex items-center justify-center shrink-0 border border-[#E53935]/30">
                  <ShieldCheck className="size-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-white">Portal de Validação Pública</h2>
                  <p className="text-xs text-stone-400">
                    Verifique a autenticidade de certificados emitidos pelo S.O.S Saber.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSearch} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="certCode" className="text-xs font-extrabold uppercase tracking-wider text-stone-300 block">
                    Código de Registro do Certificado
                  </label>
                  <div className="relative">
                    <Input
                      id="certCode"
                      placeholder="Ex: SOS-2026-M01-89F2A1"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="bg-stone-950/80 border-white/20 text-white font-mono text-sm h-12 rounded-2xl pl-4 pr-12 placeholder:text-stone-600 uppercase"
                    />
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 size-5 text-stone-500 pointer-events-none" />
                  </div>
                  <p className="text-[11px] text-stone-400 italic">
                    O código único consta no rodapé do documento (ex: SOS-2026-FINAL-88A31C).
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={!searchInput.trim()}
                  className="w-full h-12 rounded-2xl bg-[#E53935] hover:bg-[#E53935]/90 text-white font-extrabold text-sm shadow-lg shadow-[#E53935]/20 gap-2"
                >
                  <FileCheck className="size-4" /> Verificar Autenticidade do Documento
                </Button>
              </form>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-stone-400 leading-relaxed text-center">
                Apenas certificados com estado ativo no sistema retornarão confirmação com os dados do aluno no momento da emissão.
              </div>
            </div>
          ) : isLoading ? (
            /* LOADING STATE */
            <div className="py-16 text-center space-y-3">
              <Loader2 className="size-8 animate-spin text-[#E53935] mx-auto" />
              <p className="text-sm font-semibold text-stone-300">Consultando código de autenticidade no banco de dados...</p>
            </div>
          ) : !certResult || !certResult.found || certResult.status === "NOT_FOUND" ? (
            /* NOT FOUND STATE */
            <div className="py-8 text-center space-y-6">
              <div className="size-16 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
                <FileX className="size-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-white">Certificado Não Encontrado</h3>
                <p className="text-xs text-stone-400 max-w-md mx-auto leading-relaxed">
                  O código <strong className="font-mono text-stone-200">{code}</strong> não corresponde a nenhum certificado ativo emitido pela plataforma S.O.S Saber.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-stone-400">
                Certifique-se de ter digitado o código exatamente como consta no documento.
              </div>

              <div className="pt-2">
                <Button
                  onClick={() => navigate({ to: "/certificados/validar/$code", params: { code: "CONSULTA" } })}
                  variant="outline"
                  className="rounded-full border-white/20 text-white font-bold text-xs px-6"
                >
                  Tentar Outro Código
                </Button>
              </div>
            </div>
          ) : certResult.status === "REVOKED" ? (
            /* REVOKED STATE */
            <div className="py-6 space-y-6">
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive">
                <div className="size-10 rounded-xl bg-destructive/20 flex items-center justify-center shrink-0">
                  <AlertTriangle className="size-6 text-destructive" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider text-destructive">Certificado Revogado</h3>
                  <p className="text-xs text-destructive/80">
                    Este documento não é mais válido e foi oficialmente revogado pela administração.
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-stone-300 border-t border-white/10 pt-4">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-stone-400">Código de Registro:</span>
                  <span className="font-mono font-bold text-white">{certResult.code}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-stone-400">Data de Revogação:</span>
                  <span className="font-semibold text-white">
                    {certResult.revoked_at ? formatDate(certResult.revoked_at) : "Sem registro"}
                  </span>
                </div>
                <div className="space-y-1 pt-1">
                  <span className="text-stone-400 block">Motivo da Revogação:</span>
                  <p className="p-3 rounded-xl bg-white/5 border border-white/10 italic text-stone-300">
                    "{certResult.revocation_reason}"
                  </p>
                </div>
              </div>

              <div className="pt-2 text-center">
                <Button
                  onClick={() => navigate({ to: "/certificados/validar/$code", params: { code: "CONSULTA" } })}
                  variant="outline"
                  className="rounded-full border-white/20 text-white font-bold text-xs px-6"
                >
                  Nova Consulta
                </Button>
              </div>
            </div>
          ) : (
            /* VALID & AUTHENTIC STATE */
            <>
              {/* Top Banner Verification Status */}
              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <ShieldCheck className="size-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-sm uppercase tracking-wider">Certificado Autêntico</h3>
                    <p className="text-xs text-emerald-300/80 truncate">
                      Documento emitido eletronicamente pela plataforma educacional S.O.S Saber.
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate({ to: "/certificados/validar/$code", params: { code: "CONSULTA" } })}
                  className="text-xs text-stone-400 hover:text-white shrink-0"
                >
                  Outro código
                </Button>
              </div>

              {/* Details list */}
              <div className="space-y-4 pt-2">
                <div className="border-b border-white/10 pb-4 flex items-center gap-4">
                  {certResult.student_photo ? (
                    <img
                      src={certResult.student_photo}
                      alt={certResult.student_name}
                      className="size-14 rounded-2xl object-cover border-2 border-[#E53935] shadow-md shrink-0"
                    />
                  ) : (
                    <div className="size-14 rounded-2xl bg-[#E53935]/20 text-[#E53935] flex items-center justify-center font-black text-xl border border-[#E53935]/40 shrink-0">
                      {certResult.student_name?.slice(0, 2).toUpperCase() || "SS"}
                    </div>
                  )}

                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                      Aluno Certificado
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white truncate mt-0.5">
                      {certResult.student_name}
                    </h2>
                  </div>
                </div>

                <div className="border-b border-white/10 pb-4">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                    Programa de Ensino
                  </span>
                  <h4 className="text-base font-bold text-stone-200 mt-0.5">
                    {certResult.module_name}
                  </h4>
                  <span className="inline-block mt-1 text-[10px] font-bold text-[#E53935] uppercase tracking-wider bg-[#E53935]/10 px-2.5 py-0.5 rounded-full border border-[#E53935]/20">
                    {certResult.kind === "final" ? "Formação Integral Completa" : "Módulo Especializado"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                      <Award className="size-3 text-[#E53935]" /> Aproveitamento Real
                    </span>
                    <span className="text-sm font-bold text-white mt-1 block">
                      {certResult.score}% no simulado
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                      <Clock className="size-3 text-[#E53935]" /> Carga Registrada
                    </span>
                    <span className="text-sm font-bold text-white mt-1 block">
                      {certResult.hours || 1} horas
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                      <Calendar className="size-3 text-[#E53935]" /> Data de Emissão
                    </span>
                    <span className="text-xs font-semibold text-stone-300 mt-1 block">
                      {certResult.issued_at ? formatDate(certResult.issued_at) : "Sem registro"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                      Código de Registro
                    </span>
                    <span className="text-xs font-mono font-bold text-stone-200 mt-1 block tracking-wider">
                      {certResult.code}
                    </span>
                  </div>
                </div>
              </div>

              {/* Educational Disclaimer */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-stone-400 leading-relaxed text-center">
                <p>
                  <strong>Formação educacional em primeiros socorros.</strong> Este certificado atesta a conclusão de capacitação teórica continuada no ambiente digital S.O.S Saber.
                </p>
              </div>

              <div className="flex justify-center pt-2">
                <Button asChild className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white font-bold text-xs px-6">
                  <Link to="/modulos">Conhecer a Plataforma S.O.S Saber</Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
