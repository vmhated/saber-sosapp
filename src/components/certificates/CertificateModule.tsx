import React from "react";
import { ModuleCertificateData } from "./types";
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
import { Award, Clock, Calendar, CheckCircle2, ShieldCheck } from "lucide-react";

interface CertificateModuleProps {
  data: ModuleCertificateData;
  scale?: number;
  className?: string;
}

export function CertificateModule({
  data,
  scale = 1,
  className = "",
}: CertificateModuleProps) {
  return (
    <div
      className={`relative w-[1120px] h-[792px] bg-[#FAF8F5] text-stone-900 shadow-2xl overflow-hidden select-none rounded-2xl flex flex-col justify-between p-10 print:shadow-none print:m-0 ${className}`}
      style={{
        aspectRatio: "1.414 / 1",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left",
        boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(180, 83, 9, 0.15)",
      }}
    >
      {/* 1. Mathematical Security Guilloché Border */}
      <GuillocheSecurityBorder color="#B91C1C" opacity={0.35} />

      {/* 2. Microprint and Security Background Texture */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Subtle Guilloché Watermark in Center */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-15">
          <GuillocheRosette size={420} color="#DC2626" />
        </div>

        {/* Ambient warm corner glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
      </div>

      {/* Top Header */}
      <div className="relative z-10 space-y-3">
        <CertificateBrandHeader kind="module" theme="light" />

        {/* Certificate Code & Metadata Bar */}
        <div className="flex items-center justify-between text-xs font-mono px-2 pt-0.5">
          <span className="flex items-center gap-1.5 font-sans font-extrabold text-stone-800 text-[11px]">
            <CheckCircle2 className="size-3.5 text-[#E53935]" /> MÓDULO DE ESPECIALIZAÇÃO CERTIFICADO
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-stone-600 font-bold uppercase tracking-wider">
              REGISTRO:
            </span>
            <span className="bg-stone-200/80 px-2.5 py-0.5 rounded-md border border-stone-300 text-stone-900 font-bold tracking-wider">
              {data.certificateCode}
            </span>
          </div>
        </div>
      </div>

      {/* Main Certificate Body */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center space-y-4 px-4">
        {/* Main Title & Subtitle */}
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.35em] text-[#B91C1C] block">
            REPÚBLICA FEDERATIVA DO BRASIL • PLATAFORMA S.O.S SABER
          </span>
          <h1
            className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-stone-950"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            CERTIFICADO DE CONCLUSÃO
          </h1>
          <p className="text-[11px] uppercase tracking-[0.25em] text-stone-600 font-bold">
            Especialização Técnica em Primeiros Socorros & Suporte de Vida
          </p>
        </div>

        {/* Vital sign separator line */}
        <div className="w-56 max-w-full">
          <CertificateVitalLine color="#DC2626" />
        </div>

        {/* Student Section with Honor Seal & Photo */}
        <div className="flex items-center justify-center gap-6 my-1 w-full max-w-3xl">
          <CertificateHonorSeal variant="crimson" size={82} />

          <CertificateStudentPhoto
            photoUrl={data.studentPhoto}
            studentName={data.studentName}
            size={96}
            dark={false}
          />

          <div className="text-left space-y-1 flex-1 min-w-0">
            <span className="text-[11px] font-bold text-stone-600 uppercase tracking-widest block">
              Certificamos que
            </span>
            <h2
              className="text-2xl sm:text-3xl font-serif font-black text-stone-950 tracking-tight leading-tight truncate"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {data.studentName}
            </h2>
            <p className="text-[11.5px] text-stone-600 leading-relaxed">
              concluiu com êxito todas as etapas curriculares, simulações interativas e avaliações práticas do módulo:
            </p>
          </div>
        </div>

        {/* Module Title Box */}
        <div className="w-full max-w-3xl bg-gradient-to-r from-stone-100 via-red-50/60 to-stone-100 border border-stone-300/90 rounded-2xl py-3 px-6 shadow-xs">
          <h3 className="text-lg sm:text-xl font-serif font-black text-[#B91C1C] uppercase tracking-wide">
            {data.moduleName}
          </h3>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-6 w-full max-w-2xl">
          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white border border-stone-200 shadow-xs">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-stone-600 flex items-center gap-1">
              <Award className="size-3 text-[#E53935]" /> Aproveitamento
            </span>
            <span className="text-base font-black text-stone-950 mt-0.5">
              {data.score}% no simulado
            </span>
          </div>

          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white border border-stone-200 shadow-xs">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-stone-600 flex items-center gap-1">
              <Clock className="size-3 text-[#E53935]" /> Carga Registrada
            </span>
            <span className="text-base font-black text-stone-950 mt-0.5">
              {data.moduleTime}
            </span>
          </div>

          <div className="flex flex-col items-center p-2.5 rounded-xl bg-white border border-stone-200 shadow-xs">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-stone-600 flex items-center gap-1">
              <Calendar className="size-3 text-[#E53935]" /> Data de Emissão
            </span>
            <span className="text-xs font-black text-stone-950 mt-1">
              {data.completionDate}
            </span>
          </div>
        </div>

        {/* Institutional Signatures Block */}
        <CertificateSignaturesBlock theme="light" />
      </div>

      {/* Footer & QR Code */}
      <div className="relative z-10 flex items-end justify-between w-full pt-3 border-t border-stone-300/80">
        <div className="flex-1 pr-6 flex flex-col justify-between">
          <CertificateEducationalDisclaimer theme="light" />
        </div>

        {/* Validation QR Code & Digital Stamp */}
        <div className="flex items-center gap-3 shrink-0">
          <CertificateDigitalStamp code={data.certificateCode} variant="crimson" />

          <div className="text-right space-y-0.5">
            <span className="text-[8.5px] font-black uppercase tracking-widest text-[#B91C1C] block font-mono">
              VALIDAÇÃO DIGITAL
            </span>
            <span className="text-[9.5px] font-semibold text-stone-600 block">
              Aponte a câmera
            </span>
          </div>

          <CertificateQRCode value={data.verificationUrl} size={64} />
        </div>
      </div>
    </div>
  );
}
