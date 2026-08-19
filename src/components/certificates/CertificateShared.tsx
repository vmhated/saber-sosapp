import React from "react";
import { User, ShieldCheck } from "lucide-react";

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
        isDark ? "border-white/15" : "border-[#D4D4D8]"
      }`}
    >
      {/* Brand logo & Institutional Title */}
      <div className="flex items-center gap-3.5">
        <div
          className={`size-11 rounded-xl flex items-center justify-center font-black text-2xl select-none shadow-md ${
            isDark
              ? "bg-[#DC2626] text-white shadow-black/40 ring-1 ring-[#F87171]/40"
              : "bg-[#E53935] text-white shadow-[#D4D4D8]"
          }`}
        >
          +
        </div>
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-2.5">
            <span
              className={`font-black text-2xl tracking-tight font-serif ${
                isDark ? "text-white" : "text-[#18181B]"
              }`}
            >
              S.O.S <span className="text-[#E53935]">SABER</span>
            </span>
            <span
              className={`text-[9px] uppercase tracking-widest font-extrabold px-2.5 py-0.5 rounded-full border ${
                isDark
                  ? "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/30"
                  : "bg-[#F4F4F5] text-[#3F3F46] border-[#D4D4D8]"
              }`}
            >
              {kind === "final" ? "✦ Formação Master Integral" : "Módulo de Especialização"}
            </span>
          </div>
          <span
            className={`text-[9.5px] font-bold uppercase tracking-[0.22em] ${
              isDark ? "text-[#A1A1AA]" : "text-[#71717A]"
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
            ? "bg-white/5 border-white/10 text-[#D4D4D8]"
            : "bg-[#FAFAFA] border-[#E4E4E7] text-[#3F3F46]"
        }`}
      >
        <ShieldCheck className="size-4 text-[#E53935]" />
        <div className="flex flex-col text-right leading-none">
          <span className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold">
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
          ? "bg-[#18181B] border border-[#F59E0B]/40"
          : "bg-[#F4F4F5] border border-[#D4D4D8]"
      }`}
      style={{ width: size, height: size }}
    >
      <div
        className={`size-full rounded-xl overflow-hidden flex items-center justify-center ${
          dark ? "bg-[#18181B] text-[#E4E4E7]" : "bg-[#F4F4F5] text-[#3F3F46]"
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
      <div className={`absolute -top-1 -left-1 size-2.5 border-t-2 border-l-2 ${dark ? "border-[#F59E0B]" : "border-[#E53935]"}`} />
      <div className={`absolute -top-1 -right-1 size-2.5 border-t-2 border-r-2 ${dark ? "border-[#F59E0B]" : "border-[#E53935]"}`} />
      <div className={`absolute -bottom-1 -left-1 size-2.5 border-b-2 border-l-2 ${dark ? "border-[#F59E0B]" : "border-[#E53935]"}`} />
      <div className={`absolute -bottom-1 -right-1 size-2.5 border-b-2 border-r-2 ${dark ? "border-[#F59E0B]" : "border-[#E53935]"}`} />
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
              isDark ? "text-[#FDE68A]" : "text-[#27272A]"
            }`}
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Dr. Victor Manoel
          </span>
        </div>
        <div
          className={`w-44 h-px mb-1.5 ${
            isDark ? "bg-[#52525B]" : "bg-[#A1A1AA]"
          }`}
        />
        <span
          className={`text-[9.5px] font-extrabold uppercase tracking-wider ${
            isDark ? "text-[#E4E4E7]" : "text-[#27272A]"
          }`}
        >
          Coordenação Técnica & Simulação
        </span>
        <span className="text-[8px] text-[#A1A1AA] font-medium">
          Conselho de Emergência Pré-Hospitalar
        </span>
      </div>

      {/* Signature 2 */}
      <div className="flex flex-col items-center text-center">
        <div className="h-9 flex items-center justify-center">
          <span
            className={`font-serif italic font-medium text-lg select-none tracking-wide ${
              isDark ? "text-[#FDE68A]" : "text-[#27272A]"
            }`}
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Direção S.O.S Saber
          </span>
        </div>
        <div
          className={`w-44 h-px mb-1.5 ${
            isDark ? "bg-[#52525B]" : "bg-[#A1A1AA]"
          }`}
        />
        <span
          className={`text-[9.5px] font-extrabold uppercase tracking-wider ${
            isDark ? "text-[#E4E4E7]" : "text-[#27272A]"
          }`}
        >
          Diretoria Pedagógica
        </span>
        <span className="text-[8px] text-[#A1A1AA] font-medium">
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
        isDark ? "text-[#A1A1AA]" : "text-[#71717A]"
      }`}
    >
      <p>
        <strong className={isDark ? "text-[#E4E4E7]" : "text-[#27272A]"}>
          Certificação educacional continuada.
        </strong>{" "}
        Este certificado eletrônico atesta o cumprimento integral dos módulos teórico-práticos e simulados interativos de primeiros socorros conforme as diretrizes e protocolos de suporte à vida.
      </p>
    </div>
  );
}
