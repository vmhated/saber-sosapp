import React from "react";

/**
 * High-precision vector Guilloché mathematical security patterns and seals
 * inspired by banknote engraving, royal diplomas, and medical distinction awards.
 */

interface GuillocheProps {
  className?: string;
  color?: string;
  opacity?: number;
}

/**
 * Intricate Guilloché outer security border with ornate corner brackets
 */
export function GuillocheSecurityBorder({
  className = "",
  color = "#E53935",
  opacity = 0.4,
}: GuillocheProps) {
  return (
    <svg
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      viewBox="0 0 1120 792"
    >
      <defs>
        <pattern id="guillocheWavePattern" width="40" height="20" patternUnits="userSpaceOnUse">
          <path
            d="M 0 10 C 10 0, 30 20, 40 10 M 0 15 C 10 5, 30 25, 40 15 M 0 5 C 10 -5, 30 15, 40 5"
            fill="none"
            stroke={color}
            strokeWidth="0.5"
            strokeOpacity={opacity * 0.75}
          />
        </pattern>
        <linearGradient id="goldMetallicGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="30%" stopColor="#FDE68A" />
          <stop offset="60%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id="crimsonMetallicGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="35%" stopColor="#FCA5A5" />
          <stop offset="70%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
      </defs>

      {/* Main outer border frame */}
      <rect
        x="18"
        y="18"
        width="1084"
        height="756"
        rx="16"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity={opacity}
      />

      {/* Inner thin accent frame */}
      <rect
        x="24"
        y="24"
        width="1072"
        height="744"
        rx="12"
        fill="none"
        stroke={color}
        strokeWidth="0.75"
        strokeOpacity={opacity * 0.7}
        strokeDasharray="4 2"
      />

      {/* Embedded guilloche wave ribbons along borders */}
      <rect
        x="28"
        y="28"
        width="1064"
        height="736"
        rx="10"
        fill="none"
        stroke={color}
        strokeWidth="0.5"
        strokeOpacity={opacity * 0.5}
      />

      {/* Corner Ornaments */}
      {/* Top Left */}
      <g transform="translate(24, 24)">
        <path
          d="M0 0 L45 0 C 25 10, 10 25, 0 45 Z"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity * 0.9}
        />
        <circle
          cx="16"
          cy="16"
          r="4"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity}
        />
        <path d="M6 6 L28 6 M6 6 L6 28" stroke={color} strokeWidth="2" strokeOpacity={opacity} />
      </g>

      {/* Top Right */}
      <g transform="translate(1096, 24)">
        <path
          d="M0 0 L-45 0 C -25 10, -10 25, 0 45 Z"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity * 0.9}
        />
        <circle
          cx="-16"
          cy="16"
          r="4"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity}
        />
        <path
          d="M-6 6 L-28 6 M-6 6 L-6 28"
          stroke={color}
          strokeWidth="2"
          strokeOpacity={opacity}
        />
      </g>

      {/* Bottom Left */}
      <g transform="translate(24, 768)">
        <path
          d="M0 0 L45 0 C 25 -10, 10 -25, 0 -45 Z"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity * 0.9}
        />
        <circle
          cx="16"
          cy="-16"
          r="4"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity}
        />
        <path
          d="M6 -6 L28 -6 M6 -6 L6 -28"
          stroke={color}
          strokeWidth="2"
          strokeOpacity={opacity}
        />
      </g>

      {/* Bottom Right */}
      <g transform="translate(1096, 768)">
        <path
          d="M0 0 L-45 0 C -25 -10, -10 -25, 0 -45 Z"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity * 0.9}
        />
        <circle
          cx="-16"
          cy="-16"
          r="4"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeOpacity={opacity}
        />
        <path
          d="M-6 -6 L-28 -6 M-6 -6 L-6 -28"
          stroke={color}
          strokeWidth="2"
          strokeOpacity={opacity}
        />
      </g>
    </svg>
  );
}

/**
 * Mathematical Guilloché Rosette Seal (24-fold hypotrochoid pattern)
 */
export function GuillocheRosette({
  size = 120,
  color = "#E53935",
  className = "",
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  const loops = 24;
  const paths: string[] = [];
  const R = 44;

  for (let i = 0; i < loops; i++) {
    const angle = (i * 2 * Math.PI) / loops;
    const x1 = 50 + R * Math.cos(angle);
    const y1 = 50 + R * Math.sin(angle);
    const angleMid = angle + Math.PI / loops;
    const cx = 50 + (R + 12) * Math.cos(angleMid);
    const cy = 50 + (R + 12) * Math.sin(angleMid);
    const x2 = 50 + R * Math.cos(angle + (2 * Math.PI) / loops);
    const y2 = 50 + R * Math.sin(angle + (2 * Math.PI) / loops);
    paths.push(`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
  }

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`select-none pointer-events-none ${className}`}
    >
      <circle
        cx="50"
        cy="50"
        r="48"
        fill="none"
        stroke={color}
        strokeWidth="0.5"
        strokeOpacity="0.3"
      />
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke={color}
        strokeWidth="0.8"
        strokeOpacity="0.5"
        strokeDasharray="1.5 1.5"
      />
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke={color}
        strokeWidth="0.6"
        strokeOpacity="0.4"
      />
      <circle
        cx="50"
        cy="50"
        r="22"
        fill="none"
        stroke={color}
        strokeWidth="0.75"
        strokeOpacity="0.6"
      />

      {paths.map((dStr, idx) => (
        <path
          key={idx}
          d={dStr}
          fill="none"
          stroke={color}
          strokeWidth="0.5"
          strokeOpacity="0.45"
        />
      ))}

      {/* Central star rays */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const rad = (idx * Math.PI) / 6;
        const x1 = 50 + 24 * Math.cos(rad);
        const y1 = 50 + 24 * Math.sin(rad);
        const x2 = 50 + 32 * Math.cos(rad);
        const y2 = 50 + 32 * Math.sin(rad);
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeWidth="0.6"
            strokeOpacity="0.5"
          />
        );
      })}
    </svg>
  );
}

/**
 * 3D Embossed Seal of Distinction & Lifesaving Honor (Gold or Crimson Metal)
 */
export function CertificateHonorSeal({
  variant = "crimson",
  size = 90,
  className = "",
}: {
  variant?: "crimson" | "gold";
  size?: number;
  className?: string;
}) {
  const isGold = variant === "gold";

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer Ribbon Tail Accents */}
      <div className="absolute -bottom-3 flex justify-center gap-1.5 w-full pointer-events-none">
        <div
          className={`w-3.5 h-6 rounded-b-xs shadow-md transform -rotate-12 ${
            isGold
              ? "bg-gradient-to-b from-amber-600 to-amber-900"
              : "bg-gradient-to-b from-red-600 to-red-950"
          }`}
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)" }}
        />
        <div
          className={`w-3.5 h-6 rounded-b-xs shadow-md transform rotate-12 ${
            isGold
              ? "bg-gradient-to-b from-amber-600 to-amber-900"
              : "bg-gradient-to-b from-red-600 to-red-950"
          }`}
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)" }}
        />
      </div>

      {/* Main Medal Disk */}
      <div
        className={`relative size-full rounded-full p-1.5 shadow-xl flex items-center justify-center ${
          isGold
            ? "bg-gradient-to-br from-[#FFE7A0] via-[#D97706] to-[#78350F] ring-2 ring-amber-400/40"
            : "bg-gradient-to-br from-[#FFA8A8] via-[#DC2626] to-[#450A0A] ring-2 ring-red-500/40"
        }`}
      >
        {/* Inner concentric ring with metallic radial finish */}
        <div
          className={`size-full rounded-full p-1 flex flex-col items-center justify-center text-center relative border ${
            isGold
              ? "bg-gradient-to-b from-amber-950 via-stone-950 to-amber-950 border-amber-300/40 text-amber-200"
              : "bg-gradient-to-b from-stone-950 via-red-950 to-stone-950 border-red-300/40 text-red-100"
          }`}
        >
          {/* Micro dots perimeter */}
          <div className="absolute inset-1 rounded-full border border-dotted border-white/30 pointer-events-none" />

          {/* Star of Life / Medical cross icon */}
          <div className="relative z-10 flex flex-col items-center">
            <svg
              viewBox="0 0 24 24"
              className={`size-6 drop-shadow-sm ${isGold ? "text-amber-300" : "text-red-400"}`}
              fill="currentColor"
            >
              {/* Star of life / Cross */}
              <path d="M10.5 2h3v6.2l5.4-3.1 1.5 2.6-5.4 3.1 5.4 3.1-1.5 2.6-5.4-3.1V22h-3v-6.2l-5.4 3.1-1.5-2.6 5.4-3.1-5.4-3.1 1.5-2.6 5.4 3.1V2z" />
            </svg>
            <span className="text-[7px] font-black uppercase tracking-[0.2em] mt-0.5 font-mono drop-shadow">
              S.O.S SABER
            </span>
            <span
              className={`text-[5.5px] font-extrabold uppercase tracking-widest leading-none ${
                isGold ? "text-amber-400" : "text-red-300"
              }`}
            >
              {isGold ? "DISTINCTION" : "CERTIFIED"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Official Cryptographic Digital Stamp & Verification Watermark
 */
export function CertificateDigitalStamp({
  code,
  variant = "crimson",
}: {
  code: string;
  variant?: "crimson" | "gold";
}) {
  const isGold = variant === "gold";

  return (
    <div className="relative flex items-center gap-2 select-none">
      <div
        className={`size-12 rounded-full border-2 flex items-center justify-center p-1 font-mono text-[6.5px] font-bold text-center leading-tight tracking-wider uppercase ${
          isGold
            ? "border-amber-400/50 text-amber-300/80 bg-amber-400/5"
            : "border-[#E53935]/40 text-[#E53935]/80 bg-[#E53935]/5"
        }`}
      >
        <div className="size-full rounded-full border border-dashed border-current flex flex-col items-center justify-center p-0.5">
          <span className="text-[5px] font-black">AUTÊNTICO</span>
          <span className="text-[6.5px] font-black leading-none my-0.5">S.O.S</span>
          <span className="text-[4.5px] opacity-75">{code.slice(-6)}</span>
        </div>
      </div>
    </div>
  );
}
