import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, CheckCircle2, Award, Calendar, Clock, User, ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/certificados/validar/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `Validação de Certificado ${params.code} — S.O.S Saber` },
      { name: "description", content: "Verificação pública de autenticidade do certificado educacional S.O.S Saber." }
    ],
  }),
  component: CertificateValidationPage,
});

function CertificateValidationPage() {
  const { code } = Route.useParams();

  // Parse code or fallback for demonstration
  const isFinal = code.includes("FINAL");

  const mockData = {
    code: code || "SOS-2026-M01-9F83A2",
    studentName: "Victor Manoel",
    title: isFinal ? "Formação Integral em Primeiros Socorros" : "Suporte Básico de Vida & RCP",
    type: isFinal ? "Formação Completa" : "Módulo de Especialização",
    score: 94,
    hours: isFinal ? "32 horas" : "4h 30min",
    issueDate: "17 de Agosto de 2026",
    status: "VÁLIDO E AUTÊNTICO"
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
          
          {/* Top Banner Verification Status */}
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <div className="size-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-6" />
            </div>
            <div>
              <h3 className="font-black text-sm uppercase tracking-wider">Certificado Autêntico</h3>
              <p className="text-xs text-emerald-300/80">
                Documento emitido eletronicamente pela plataforma educacional S.O.S Saber.
              </p>
            </div>
          </div>

          {/* Details list */}
          <div className="space-y-4 pt-2">
            <div className="border-b border-white/10 pb-4">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                Aluno Certificado
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5 flex items-center gap-2">
                <User className="size-5 text-[#E53935]" /> {mockData.studentName}
              </h2>
            </div>

            <div className="border-b border-white/10 pb-4">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                Programa de Ensino
              </span>
              <h4 className="text-base font-bold text-stone-200 mt-0.5">
                {mockData.title}
              </h4>
              <span className="inline-block mt-1 text-[10px] font-bold text-[#E53935] uppercase tracking-wider bg-[#E53935]/10 px-2.5 py-0.5 rounded-full border border-[#E53935]/20">
                {mockData.type}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                  <Award className="size-3 text-[#E53935]" /> Aproveitamento
                </span>
                <span className="text-sm font-bold text-white mt-1 block">
                  {mockData.score}% no simulado
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                  <Clock className="size-3 text-[#E53935]" /> Carga Registrada
                </span>
                <span className="text-sm font-bold text-white mt-1 block">
                  {mockData.hours}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                  <Calendar className="size-3 text-[#E53935]" /> Data de Conclusão
                </span>
                <span className="text-xs font-semibold text-stone-300 mt-1 block">
                  {mockData.issueDate}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block">
                  Código de Registro
                </span>
                <span className="text-xs font-mono font-bold text-stone-200 mt-1 block tracking-wider">
                  {mockData.code}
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
              <Link to="/modulos">
                Conhecer a Plataforma S.O.S Saber
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
