import React from "react";
import { User, ShieldCheck, CheckCircle2 } from "lucide-react";

interface CertificateBrandHeaderProps {
  kind?: "module" | "final";
  theme?: "light" | "dark";
}

export function CertificateBrandHeader({
  kind = "module",
  theme = "light"
}: CertificateBrandHeaderProps) {
  const isDark = theme === "dark";

  return (
    <div
      className={`flex items-center justify-between w-full pb-3 border-b ${
        isDark ? "border-white/15" : "border-stone-300/80"
      }`}
    >
      {/* Brand logo & Institutional Title */}
      <div className="flex items-center gap-3.5">
        <div
          className={`size-11 rounded-xl flex items-center justify-center font-black text-2xl select-none shadow-md ${
            isDark
              ? "bg-gradient-to-br from-red-500 to-red-700 text-white shadow-red-900/40 ring-1 ring-red-400/40"
              : "bg-[#E53935] text-white shadow-stone-300"
          }`}
        >
          +
        </div>
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-2.5">
            <span
              className={`font-black text-2xl tracking-tight font-serif ${
                isDark ? "text-white" : "text-stone-900"
              }`}
            >
              S.O.S <span className="text-[#E53935]">SABER</span>
            </span>
            <span
              className={`text-[9px] uppercase tracking-widest font-extrabold px-2.5 py-0.5 rounded-full border ${
                isDark
                  ? "bg-amber-400/10 text-amber-300 border-amber-400/30"
                  : "bg-stone-100 text-stone-700 border-stone-300"
              }`}
            >
              {kind === "final" ? "✦ Formação Master Integral" : "Módulo de Especialização"}
            </span>
          </div>
          <span
            className={`text-[9.5px] font-bold uppercase tracking-[0.22em] ${
              isDark ? "text-stone-400" : "text-stone-500"
            }`}
          >
            Academia Digital de Primeiros Socorros & Simulação Médica
          </span>
        </div>
      </div>

      {/* Security Accreditation Stamp */}
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
          isDark
            ? "bg-white/5 border-white/10 text-stone-300"
            : "bg-stone-50 border-stone-200 text-stone-700"
        }`}
      >
        <ShieldCheck className="size-4 text-[#E53935]" />
        <div className="flex flex-col text-right leading-none">
          <span className="text-[8px] uppercase tracking-widest text-stone-400 font-bold">
            Registro Oficial
          </span>
          <span className="text-[10px] font-extrabold tracking-tight mt-0.5">
            Autenticado em Nuvem
          </span>
        </div>
      </div>
    </div>
  );
}

export function CertificateVitalLine({
  color = "#E53935",
  className = ""
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 400 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-4 ${className}`}
      preserveAspectRatio="none"
    >
      <path
        d="M0 12 H140 L152 3 L162 21 L172 6 L182 17 L192 12 H400"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.85"
      />
    </svg>
  );
}

export function CertificateStudentPhoto({
  photoUrl,
  studentName,
  size = 104,
  dark = false
}: {
  photoUrl?: string | null;
  studentName: string;
  size?: number;
  dark?: boolean;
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
      className={`relative shrink-0 rounded-2xl p-1 shadow-lg ${
        dark
          ? "bg-gradient-to-b from-amber-300/30 via-white/10 to-amber-900/30 ring-1 ring-amber-400/30"
          : "bg-gradient-to-b from-stone-200 via-stone-300 to-stone-400 ring-1 ring-stone-900/10"
      }`}
      style={{ width: size, height: size }}
    >
      <div
        className={`size-full rounded-xl overflow-hidden flex items-center justify-center ${
          dark ? "bg-stone-900 text-stone-200" : "bg-stone-100 text-stone-700"
        }`}
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={`Foto do Aluno ${studentName}`}
            crossOrigin="anonymous"
            onError={() => setImgError(true)}
            className="size-full object-cover object-center"
          />
        ) : (
          <div className="size-full flex flex-col items-center justify-center font-extrabold select-none">
            <span className="text-xl tracking-wider">{initials || "AL"}</span>
            <User className="size-3.5 opacity-60 mt-0.5" />
          </div>
        )}
      </div>

      {/* Gold/Crimson corner brackets */}
      <div className={`absolute -top-1 -left-1 size-2.5 border-t-2 border-l-2 ${dark ? "border-amber-400" : "border-[#E53935]"}`} />
      <div className={`absolute -top-1 -right-1 size-2.5 border-t-2 border-r-2 ${dark ? "border-amber-400" : "border-[#E53935]"}`} />
      <div className={`absolute -bottom-1 -left-1 size-2.5 border-b-2 border-l-2 ${dark ? "border-amber-400" : "border-[#E53935]"}`} />
      <div className={`absolute -bottom-1 -right-1 size-2.5 border-b-2 border-r-2 ${dark ? "border-amber-400" : "border-[#E53935]"}`} />
    </div>
  );
}

/**
 * Official institutional signature lines with signature scripts and titles
 */
export function CertificateSignaturesBlock({
  theme = "light"
}: {
  theme?: "light" | "dark";
}) {
  const isDark = theme === "dark";

  return (
    <div className="grid grid-cols-2 gap-12 w-full max-w-lg mx-auto pt-1">
      {/* Signature 1 */}
      <div className="flex flex-col items-center text-center">
        <div className="h-9 flex items-center justify-center">
          <span
            className={`font-serif italic font-medium text-lg select-none tracking-wide ${
              isDark ? "text-amber-200/90" : "text-stone-800"
            }`}
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Dr. Victor Manoel
          </span>
        </div>
        <div
          className={`w-44 h-px mb-1.5 ${
            isDark ? "bg-gradient-to-r from-transparent via-white/40 to-transparent" : "bg-gradient-to-r from-transparent via-stone-400 to-transparent"
          }`}
        />
        <span
          className={`text-[9.5px] font-extrabold uppercase tracking-wider ${
            isDark ? "text-stone-200" : "text-stone-800"
          }`}
        >
          Coordenação Técnica & Simulação
        </span>
        <span className="text-[8px] text-stone-400 font-medium">
          Conselho de Emergência Pré-Hospitalar
        </span>
      </div>

      {/* Signature 2 */}
      <div className="flex flex-col items-center text-center">
        <div className="h-9 flex items-center justify-center">
          <span
            className={`font-serif italic font-medium text-lg select-none tracking-wide ${
              isDark ? "text-amber-200/90" : "text-stone-800"
            }`}
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Direção S.O.S Saber
          </span>
        </div>
        <div
          className={`w-44 h-px mb-1.5 ${
            isDark ? "bg-gradient-to-r from-transparent via-white/40 to-transparent" : "bg-gradient-to-r from-transparent via-stone-400 to-transparent"
          }`}
        />
        <span
          className={`text-[9.5px] font-extrabold uppercase tracking-wider ${
            isDark ? "text-stone-200" : "text-stone-800"
          }`}
        >
          Diretoria Pedagógica
        </span>
        <span className="text-[8px] text-stone-400 font-medium">
          Plataforma Educacional S.O.S Saber
        </span>
      </div>
    </div>
  );
}

export function CertificateEducationalDisclaimer({
  theme = "light"
}: {
  theme?: "light" | "dark";
}) {
  const isDark = theme === "dark";

  return (
    <div
      className={`text-[9px] text-left leading-relaxed max-w-xl ${
        isDark ? "text-stone-400" : "text-stone-500"
      }`}
    >
      <p>
        <strong className={isDark ? "text-stone-200" : "text-stone-800"}>
          Certificação educacional continuada.
        </strong>{" "}
        Este certificado eletrônico atesta o cumprimento integral dos módulos teórico-práticos e simulados interativos de primeiros socorros conforme as diretrizes e protocolos de suporte à vida.
      </p>
    </div>
  );
}
