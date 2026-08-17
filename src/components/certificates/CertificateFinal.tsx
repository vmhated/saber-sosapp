import React from "react";
import { FinalCertificateData } from "./types";
import { CertificateQRCode } from "./CertificateQRCode";
import {
  CertificateBrandHeader,
  CertificateVitalLine,
  CertificateStudentPhoto,
  CertificateEducationalDisclaimer
} from "./CertificateShared";
import { Trophy, Clock, Calendar, CheckCheck, Sparkles } from "lucide-react";

interface CertificateFinalProps {
  data: FinalCertificateData;
  scale?: number;
  className?: string;
}

export function CertificateFinal({
  data,
  scale = 1,
  className = ""
}: CertificateFinalProps) {
  return (
    <div
      className={`relative w-[1120px] h-[792px] bg-stone-950 text-white shadow-2xl overflow-hidden select-none border border-stone-800 rounded-2xl flex flex-col justify-between p-12 ${className}`}
      style={{
        aspectRatio: "1.414 / 1",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left"
      }}
    >
      {/* Editorial Luxury Geometric Gridlines & Accents */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Deep ambient red aura */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#E53935]/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-[#E53935]/5 rounded-full blur-3xl" />

        {/* Framing border with corner brackets */}
        <div className="absolute inset-4 border border-white/10 rounded-xl" />

        {/* Technical crosshairs and grid ticks */}
        <div className="absolute top-8 left-8 text-white/20 font-mono text-[9px] tracking-widest uppercase">
          LAT 03° 43' S • LON 38° 32' W // SEC-V2
        </div>
        <div className="absolute top-8 right-8 text-white/20 font-mono text-[9px] tracking-widest uppercase">
          HASH: {data.certificateCode}
        </div>

        {/* Minimal geometric corners */}
        <div className="absolute top-4 left-4 size-4 border-t-2 border-l-2 border-[#E53935]" />
        <div className="absolute top-4 right-4 size-4 border-t-2 border-r-2 border-[#E53935]" />
        <div className="absolute bottom-4 left-4 size-4 border-b-2 border-l-2 border-[#E53935]" />
        <div className="absolute bottom-4 right-4 size-4 border-b-2 border-r-2 border-[#E53935]" />
      </div>

      {/* Top Header */}
      <div className="relative z-10 space-y-4">
        {/* Dark theme Brand header */}
        <div className="flex items-center justify-between w-full border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-[#E53935] flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-[#E53935]/20 select-none">
              +
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-black text-2xl tracking-tight text-white font-sans">
                  S.O.S <span className="text-[#E53935]">SABER</span>
                </span>
                <span className="text-[10px] uppercase tracking-widest font-extrabold px-2.5 py-0.5 rounded-full bg-[#E53935]/20 text-[#E53935] border border-[#E53935]/40 flex items-center gap-1">
                  <Sparkles className="size-2.5" /> Formação Completa
                </span>
              </div>
              <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.25em]">
                Academia Digital de Primeiros Socorros
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-stone-400 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-lg">
            <span className="text-[#E53935] font-bold">CÓDIGO:</span>
            <span className="text-white font-bold tracking-wider">{data.certificateCode}</span>
          </div>
        </div>
      </div>

      {/* Main Core Body */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center space-y-7">
        
        {/* Titles */}
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-white">
            CERTIFICADO DE CONCLUSÃO
          </h1>
          <h2 className="text-sm sm:text-base uppercase tracking-[0.3em] text-[#E53935] font-sans font-extrabold">
            Formação Integral em Primeiros Socorros & Atendimento Pré-Hospitalar
          </h2>
        </div>

        {/* Vital sign separator line */}
        <div className="w-72 max-w-full">
          <CertificateVitalLine />
        </div>

        {/* Student Section with asymmetric elegance */}
        <div className="flex items-center justify-center gap-7 my-1">
          <div className="relative">
            <CertificateStudentPhoto
              photoUrl={data.studentPhoto}
              studentName={data.studentName}
              size={115}
            />
          </div>

          <div className="text-left space-y-1.5 max-w-xl">
            <span className="text-xs font-semibold text-stone-400 uppercase tracking-widest block">
              Certificamos solenemente que
            </span>
            <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-sm">
              {data.studentName}
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed max-w-lg">
              completou com distinção todas as trilhas curriculares, estudos de caso e avaliações práticas da formação continuada.
            </p>
          </div>
        </div>

        {/* Accomplishment Stats Badge Bar */}
        <div className="grid grid-cols-4 gap-4 w-full max-w-3xl pt-1">
          <div className="flex flex-col items-center p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <CheckCheck className="size-3 text-[#E53935]" /> Módulos
            </span>
            <span className="text-lg font-black text-white mt-0.5">
              {data.completedModules} de {data.totalModules}
            </span>
          </div>

          <div className="flex flex-col items-center p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Trophy className="size-3 text-[#E53935]" /> Média Geral
            </span>
            <span className="text-lg font-black text-[#E53935] mt-0.5">
              {data.averageScore}%
            </span>
          </div>

          <div className="flex flex-col items-center p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Clock className="size-3 text-[#E53935]" /> Carga Total
            </span>
            <span className="text-lg font-black text-white mt-0.5">
              {data.totalTime}
            </span>
          </div>

          <div className="flex flex-col items-center p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
              <Calendar className="size-3 text-[#E53935]" /> Concluído em
            </span>
            <span className="text-xs font-black text-white mt-1">
              {data.completionDate}
            </span>
          </div>
        </div>
      </div>

      {/* Footer & QR Code */}
      <div className="relative z-10 flex items-end justify-between w-full pt-4 border-t border-white/10">
        <div className="flex-1 pr-8 text-stone-400">
          <div className="text-[10px] text-stone-400 text-left leading-relaxed max-w-xl">
            <p>
              <strong className="text-white">Formação educacional em primeiros socorros.</strong> Este certificado eletrônico atesta o cumprimento da formação teórico-avaliativa completa no ambiente digital S.O.S Saber.
            </p>
          </div>
        </div>

        {/* Validation QR Code */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-widest text-[#E53935] block font-mono">
              VERIFICAÇÃO PÚBLICA
            </span>
            <span className="text-[10px] font-semibold text-stone-400 block">
              Escaneie o QR Code
            </span>
          </div>
          <CertificateQRCode
            value={data.verificationUrl}
            size={70}
            className="border-white/20"
          />
        </div>
      </div>
    </div>
  );
}
