import React from "react";
import { ModuleCertificateData } from "./types";
import { CertificateQRCode } from "./CertificateQRCode";
import {
  CertificateBrandHeader,
  CertificateVitalLine,
  CertificateStudentPhoto,
  CertificateEducationalDisclaimer
} from "./CertificateShared";
import { Award, Clock, Calendar, CheckCircle2 } from "lucide-react";

interface CertificateModuleProps {
  data: ModuleCertificateData;
  scale?: number;
  className?: string;
}

export function CertificateModule({
  data,
  scale = 1,
  className = ""
}: CertificateModuleProps) {
  return (
    <div
      className={`relative w-[1120px] h-[792px] bg-white text-stone-900 shadow-2xl overflow-hidden select-none border border-stone-200/80 rounded-2xl flex flex-col justify-between p-12 ${className}`}
      style={{
        aspectRatio: "1.414 / 1",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left"
      }}
    >
      {/* Background Architectural Geometry */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top-right corner crimson accent */}
        <div className="absolute -top-24 -right-24 size-64 rounded-full bg-[#E53935]/5 blur-3xl" />
        <div className="absolute top-0 right-0 w-32 h-1 bg-[#E53935]" />
        <div className="absolute top-0 right-0 w-1 h-32 bg-[#E53935]" />

        {/* Bottom-left corner accent */}
        <div className="absolute -bottom-24 -left-24 size-64 rounded-full bg-stone-900/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-32 h-1 bg-stone-900" />
        <div className="absolute bottom-0 left-0 w-1 h-32 bg-stone-900" />

        {/* Outer subtle double border line */}
        <div className="absolute inset-4 border border-stone-200/60 rounded-xl pointer-events-none" />
      </div>

      {/* Top Header */}
      <div className="relative z-10 space-y-4">
        <CertificateBrandHeader kind="module" />
        
        {/* Certificate Code badge bar */}
        <div className="flex items-center justify-between text-xs text-stone-500 font-mono pt-1">
          <span className="flex items-center gap-1.5 font-sans font-bold text-stone-700">
            <CheckCircle2 className="size-3.5 text-[#E53935]" /> Módulo Especializado
          </span>
          <span className="tracking-wider bg-stone-100 px-3 py-1 rounded-md border border-stone-200 text-stone-700 font-semibold">
            CÓDIGO: {data.certificateCode}
          </span>
        </div>
      </div>

      {/* Main Core Body */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center space-y-6">
        
        {/* Title */}
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-serif tracking-tight text-stone-900 font-bold">
            CERTIFICADO DE CONCLUSÃO
          </h1>
          <p className="text-xs uppercase tracking-[0.25em] text-stone-400 font-sans font-bold">
            Primeiros Socorros & Atendimento de Emergência
          </p>
        </div>

        {/* Vital sign separator line */}
        <div className="w-64 max-w-full">
          <CertificateVitalLine />
        </div>

        {/* Student Section */}
        <div className="flex items-center justify-center gap-6 my-2">
          <CertificateStudentPhoto
            photoUrl={data.studentPhoto}
            studentName={data.studentName}
            size={100}
          />
          <div className="text-left space-y-1 max-w-lg">
            <span className="text-xs font-semibold text-stone-400 uppercase tracking-widest block">
              Certificamos que
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight leading-tight">
              {data.studentName}
            </h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              concluiu integralmente a grade teórico-prática e os simulados avaliativos do módulo:
            </p>
          </div>
        </div>

        {/* Module Title Box */}
        <div className="w-full max-w-3xl bg-stone-50 border border-stone-200/90 rounded-2xl py-3.5 px-6 shadow-sm">
          <h3 className="text-lg sm:text-xl font-black text-[#E53935] uppercase tracking-wide">
            {data.moduleName}
          </h3>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-8 w-full max-w-2xl pt-2">
          <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-stone-200/70 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Award className="size-3 text-[#E53935]" /> Aproveitamento
            </span>
            <span className="text-lg font-black text-stone-900 mt-0.5">
              {data.score}%
            </span>
          </div>

          <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-stone-200/70 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Clock className="size-3 text-[#E53935]" /> Carga Registrada
            </span>
            <span className="text-lg font-black text-stone-900 mt-0.5">
              {data.moduleTime}
            </span>
          </div>

          <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-stone-200/70 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Calendar className="size-3 text-[#E53935]" /> Data de Emissão
            </span>
            <span className="text-sm font-black text-stone-900 mt-1">
              {data.completionDate}
            </span>
          </div>
        </div>
      </div>

      {/* Footer & QR Code */}
      <div className="relative z-10 flex items-end justify-between w-full pt-4 border-t border-stone-200/80">
        <div className="flex-1 pr-6">
          <CertificateEducationalDisclaimer />
        </div>

        {/* Validation QR Code */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-widest text-stone-400 block">
              Autenticação Digital
            </span>
            <span className="text-[10px] font-semibold text-stone-600 block">
              Aponte a câmera
            </span>
          </div>
          <CertificateQRCode value={data.verificationUrl} size={70} />
        </div>
      </div>
    </div>
  );
}
