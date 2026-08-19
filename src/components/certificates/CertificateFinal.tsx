import React from "react";
import { FinalCertificateData } from "./types";
import { CertificateQRCode } from "./CertificateQRCode";
import {
  CertificateBrandHeader,
  CertificateVitalLine,
  CertificateStudentPhoto,
  CertificateSignaturesBlock,
  CertificateEducationalDisclaimer,
} from "./CertificateShared";
import {
  GuillocheSecurityBorder,
  GuillocheRosette,
  CertificateHonorSeal,
  CertificateDigitalStamp,
} from "./CertificateGuilloche";
import { Trophy, Clock, Calendar, CheckCheck, Sparkles, ShieldCheck } from "lucide-react";

interface CertificateFinalProps {
  data: FinalCertificateData;
  scale?: number;
  className?: string;
}

export function CertificateFinal({
  data,
  scale = 1,
  className = "",
}: CertificateFinalProps) {
  return (
    <div
      className={`relative w-[1120px] h-[792px] bg-[#0A0A0C] text-white shadow-2xl overflow-hidden select-none rounded-2xl flex flex-col justify-between p-10 print:shadow-none print:m-0 ${className}`}
      style={{
        aspectRatio: "1.414 / 1",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left",
        boxShadow: "0 30px 70px -15px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(245, 158, 11, 0.3)",
      }}
    >
      {/* 1. Mathematical Security Guilloché Border in Champagne Gold */}
      <GuillocheSecurityBorder color="#F59E0B" opacity={0.45} />

      {/* 2. Microprint and Luxury Ambient Texture */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Subtle Gold Guilloché Rosette Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-15">
          <GuillocheRosette size={460} color="#FBBF24" />
        </div>

        {/* Ambient lighting glows */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-3xl" />

        {/* Security watermark metadata ticks */}
        <div className="absolute top-7 left-12 text-amber-300/30 font-mono text-[8px] tracking-widest uppercase">
          ACADEMIA S.O.S SABER • DECRETO EDUCAÇÃO CONTINUADA // SEC-PH-2026
        </div>
        <div className="absolute top-7 right-12 text-amber-300/30 font-mono text-[8px] tracking-widest uppercase">
          CHAVE CRIPTOGRÁFICA: {data.certificateCode}
        </div>
      </div>

      {/* Top Header */}
      <div className="relative z-10 space-y-3">
        <CertificateBrandHeader kind="final" theme="dark" />

        {/* Certificate Code & Distinction Banner */}
        <div className="flex items-center justify-between text-xs font-mono px-2 pt-0.5">
          <span className="flex items-center gap-1.5 font-sans font-extrabold text-amber-300 text-[11px]">
            <Sparkles className="size-3.5" /> TITULAÇÃO MÁXIMA DE FORMAÇÃO EM PRIMEIROS SOCORROS
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">
              REGISTRO GERAL:
            </span>
            <span className="bg-white/10 px-2.5 py-0.5 rounded-md border border-amber-400/30 text-amber-300 font-bold tracking-wider">
              {data.certificateCode}
            </span>
          </div>
        </div>
      </div>

      {/* Main Certificate Core */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center space-y-4 px-4">
        {/* Main Titles */}
        <div className="space-y-1">
          <span className="text-[10.5px] font-extrabold uppercase tracking-[0.4em] text-amber-400 block drop-shadow-sm">
            REPÚBLICA FEDERATIVA DO BRASIL • PLATAFORMA S.O.S SABER
          </span>
          <h1
            className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-white drop-shadow-md"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            CERTIFICADO DE CONCLUSÃO MASTER
          </h1>
          <h2 className="text-[11.5px] uppercase tracking-[0.28em] text-amber-200/90 font-sans font-bold">
            Formação Integral em Primeiros Socorros & Atendimento Pré-Hospitalar
          </h2>
        </div>

        {/* Vital sign heartbeat line in Gold / Crimson */}
        <div className="w-64 max-w-full">
          <CertificateVitalLine color="#F59E0B" />
        </div>

        {/* Student Section with Gold Medal & Portrait */}
        <div className="flex items-center justify-center gap-7 my-1 w-full max-w-3xl">
          <CertificateHonorSeal variant="gold" size={90} />

          <CertificateStudentPhoto
            photoUrl={data.studentPhoto}
            studentName={data.studentName}
            size={102}
            dark={true}
          />

          <div className="text-left space-y-1 flex-1 min-w-0">
            <span className="text-[11px] font-bold text-amber-300/80 uppercase tracking-widest block">
              Certificamos solenemente que
            </span>
            <h3
              className="text-2xl sm:text-3xl font-serif font-black text-white tracking-tight leading-tight drop-shadow-md truncate"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {data.studentName}
            </h3>
            <p className="text-[11.5px] text-stone-300 leading-relaxed">
              concluiu integralmente com distinção e excelência avaliativa todas as trilhas curriculares, estudos de caso e simulados de suporte à vida.
            </p>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-4 gap-4 w-full max-w-3xl">
          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <CheckCheck className="size-3 text-amber-400" /> Módulos
            </span>
            <span className="text-base font-black text-white mt-0.5">
              {data.completedModules} de {data.totalModules}
            </span>
          </div>

          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Trophy className="size-3 text-amber-400" /> Média Geral
            </span>
            <span className="text-base font-black text-amber-400 mt-0.5">
              {data.averageScore}%
            </span>
          </div>

          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Clock className="size-3 text-amber-400" /> Carga Total
            </span>
            <span className="text-base font-black text-white mt-0.5">
              {data.totalTime}
            </span>
          </div>

          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Calendar className="size-3 text-amber-400" /> Concluído em
            </span>
            <span className="text-xs font-black text-white mt-1">
              {data.completionDate}
            </span>
          </div>
        </div>

        {/* Institutional Signatures Block */}
        <CertificateSignaturesBlock theme="dark" />
      </div>

      {/* Footer & QR Code */}
      <div className="relative z-10 flex items-end justify-between w-full pt-3 border-t border-white/15">
        <div className="flex-1 pr-8">
          <CertificateEducationalDisclaimer theme="dark" />
        </div>

        {/* Validation QR Code & Gold Digital Stamp */}
        <div className="flex items-center gap-3 shrink-0">
          <CertificateDigitalStamp code={data.certificateCode} variant="gold" />

          <div className="text-right space-y-0.5">
            <span className="text-[8.5px] font-black uppercase tracking-widest text-amber-400 block font-mono">
              VERIFICAÇÃO PÚBLICA
            </span>
            <span className="text-[9.5px] font-semibold text-stone-400 block">
              Escaneie o QR Code
            </span>
          </div>

          <CertificateQRCode
            value={data.verificationUrl}
            size={64}
            dark={true}
            className="border-amber-400/30"
          />
        </div>
      </div>
    </div>
  );
}
