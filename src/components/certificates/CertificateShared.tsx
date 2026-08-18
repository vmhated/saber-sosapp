import React from "react";
import { User, ShieldCheck } from "lucide-react";

export function CertificateBrandHeader({ kind = "module" }: { kind?: "module" | "final" }) {
  return (
    <div className="flex items-center justify-between w-full border-b border-stone-200/80 pb-4">
      {/* Brand logo & tagline */}
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-[#E53935] flex items-center justify-center text-white font-black text-xl shadow-md tracking-tighter select-none">
          +
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-black text-xl tracking-tight text-stone-900 font-sans">
              S.O.S <span className="text-[#E53935]">SABER</span>
            </span>
            <span className="text-[9px] uppercase tracking-widest font-extrabold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
              {kind === "final" ? "Formação Completa" : "Módulo Especializado"}
            </span>
          </div>
          <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.2em]">
            Educação Continuada em Primeiros Socorros
          </span>
        </div>
      </div>

      {/* Institutional security badge */}
      <div className="flex items-center gap-1.5 text-stone-400 text-[11px] font-semibold">
        <ShieldCheck className="size-4 text-[#E53935]" />
        <span className="tracking-wide">Certificação Oficial</span>
      </div>
    </div>
  );
}

export function CertificateVitalLine({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-4 stroke-[#E53935]/30 ${className}`}
      preserveAspectRatio="none"
    >
      <path
        d="M0 12 H150 L160 3 L170 21 L180 6 L190 15 L200 12 H400"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CertificateStudentPhoto({
  photoUrl,
  studentName,
  size = 110
}: {
  photoUrl?: string | null;
  studentName: string;
  size?: number;
}) {
  const [imgError, setImgError] = React.useState(false);

  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className="relative shrink-0 rounded-2xl p-1 bg-gradient-to-b from-stone-200 to-stone-300 shadow-md"
      style={{ width: size, height: size }}
    >
      <div className="size-full rounded-xl overflow-hidden bg-stone-100 flex items-center justify-center border border-white">
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={`Foto de ${studentName}`}
            crossOrigin="anonymous"
            onError={() => setImgError(true)}
            className="size-full object-cover object-center"
          />
        ) : (
          <div className="size-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-stone-700 font-extrabold select-none">
            <span className="text-xl tracking-wider text-stone-600">{initials || "AL"}</span>
            <User className="size-3.5 text-stone-400 mt-1" />
          </div>
        )}
      </div>

      {/* Decorative framing corner accents */}
      <div className="absolute -top-1 -left-1 size-2.5 border-t-2 border-l-2 border-[#E53935]" />
      <div className="absolute -top-1 -right-1 size-2.5 border-t-2 border-r-2 border-[#E53935]" />
      <div className="absolute -bottom-1 -left-1 size-2.5 border-b-2 border-l-2 border-[#E53935]" />
      <div className="absolute -bottom-1 -right-1 size-2.5 border-b-2 border-r-2 border-[#E53935]" />
    </div>
  );
}

export function CertificateEducationalDisclaimer() {
  return (
    <div className="text-[10px] text-stone-400 text-center leading-relaxed max-w-xl mx-auto border-t border-stone-100 pt-3">
      <p>
        <strong>Formação educacional em primeiros socorros.</strong> Este documento atesta a participação e aproveitamento avaliativo nas atividades de ensino e simulação da plataforma digital S.O.S Saber, em conformidade com as diretrizes internacionais de suporte à vida.
      </p>
    </div>
  );
}
