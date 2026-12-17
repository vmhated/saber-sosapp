import { useEffect, useId, useState, type CSSProperties } from "react";
import type { AnyCertificateData } from "./types";
import { CertificateQRCode } from "./CertificateQRCode";
import { initialsOf } from "@/lib/utils";

/** A4 paisagem a 96 dpi: 297 x 210 mm. */
export const SHEET_WIDTH = 1123;
export const SHEET_HEIGHT = 794;
const MM = SHEET_WIDTH / 297;

type Palette = {
  paper: string;
  gridMinor: string;
  gridMajor: string;
  trace: string;
  accent: string;
  ink: string;
  muted: string;
  rule: string;
  photoRing: string;
};

// Módulo: papel de ECG claro. Final: a mesma folha invertida em vermelho.
const MODULE: Palette = {
  paper: "#FFFFFF",
  gridMinor: "#FBE3E1",
  gridMajor: "#F3C4C0",
  trace: "#C8231B",
  accent: "#C8231B",
  ink: "#1B1F27",
  muted: "#5A6170",
  rule: "#E3D4D2",
  photoRing: "#C8231B",
};

const FINAL: Palette = {
  paper: "#B81D17",
  gridMinor: "#C2342E",
  gridMajor: "#CE4F49",
  trace: "#FFFFFF",
  accent: "#FFFFFF",
  ink: "#FFFFFF",
  muted: "#F6D5D2",
  rule: "#D8655F",
  photoRing: "#FFFFFF",
};

const DISPLAY = "'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif";
const TEXT = "'Plus Jakarta Sans', system-ui, sans-serif";

/** Traçado de ECG: linha de base com complexos P-QRS-T a ~80 bpm (25 mm/s). */
export function ecgPath(width: number, baseline: number, beats: number[]): string {
  let d = `M0 ${baseline}`;
  for (const x of beats) {
    const y = baseline;
    d +=
      ` L${x} ${y} Q${x + 12} ${y - 9} ${x + 24} ${y} L${x + 34} ${y}` +
      ` L${x + 38} ${y + 6} L${x + 44} ${y - 58} L${x + 51} ${y + 12} L${x + 56} ${y}` +
      ` L${x + 74} ${y} Q${x + 92} ${y - 16} ${x + 110} ${y}`;
  }
  return `${d} L${width} ${baseline}`;
}

function nameSize(name: string): number {
  const n = name.length;
  if (n <= 22) return 68;
  if (n <= 30) return 58;
  if (n <= 40) return 48;
  return 40;
}

/**
 * Carrega a foto como data URL. Assim ela entra no PDF sem depender de CORS na hora da
 * exportação, e uma foto quebrada cai nas iniciais em vez de deixar um buraco.
 */
function usePhotoDataUrl(url: string | null | undefined) {
  const [state, setState] = useState<{ src: string | null; status: "loading" | "ready" | "none" }>(
    () => ({ src: null, status: url ? "loading" : "none" }),
  );

  useEffect(() => {
    if (!url) {
      setState({ src: null, status: "none" });
      return;
    }
    if (url.startsWith("data:")) {
      setState({ src: url, status: "ready" });
      return;
    }
    let cancelled = false;
    setState({ src: null, status: "loading" });
    fetch(url, { mode: "cors", cache: "force-cache" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          }),
      )
      .then((src) => !cancelled && setState({ src, status: "ready" }))
      .catch(() => !cancelled && setState({ src: null, status: "none" }));
    return () => {
      cancelled = true;
    };
  }, [url]);

  return state;
}

interface CertificateSheetProps {
  data: AnyCertificateData;
  /** Desenha o traçado ao abrir. Desligado na exportação. */
  animate?: boolean;
}

export function CertificateSheet({ data, animate = true }: CertificateSheetProps) {
  const isFinal = data.kind === "final";
  const p = isFinal ? FINAL : MODULE;
  const uid = useId().replace(/:/g, "");
  const photo = usePhotoDataUrl(data.studentPhoto);

  const pad = 64;
  const traceY = 70;
  const trace = ecgPath(SHEET_WIDTH - pad * 2, traceY, [470, 670, 870]);
  // Endereço numa linha e código na outra, para o código nunca ser partido ao meio.
  const shortUrl = data.verificationUrl.replace(/^https?:\/\//, "");
  const cut = shortUrl.lastIndexOf("/") + 1;
  const urlPath = shortUrl.slice(0, cut);
  const urlCode = decodeURIComponent(shortUrl.slice(cut));

  const title = isFinal ? "Certificado de formação completa" : "Certificado de conclusão de módulo";

  const sentence = isFinal ? (
    <>
      concluiu {data.totalModules > 0 ? `os ${data.totalModules} módulos` : "todos os módulos"} da
      formação em primeiros socorros do S.O.S Saber, com média de{" "}
      <strong style={{ fontWeight: 700 }}>{data.averageScore}%</strong> de acertos nos simulados
      finais e <strong style={{ fontWeight: 700 }}>{data.totalTime}</strong> de estudo registradas.
    </>
  ) : (
    <>
      concluiu o módulo <strong style={{ fontWeight: 700, color: p.ink }}>{data.moduleName}</strong>
      , com <strong style={{ fontWeight: 700 }}>{data.score}%</strong> de acertos no simulado final
      e <strong style={{ fontWeight: 700 }}>{data.moduleTime}</strong> de estudo registradas.
    </>
  );

  const root: CSSProperties = {
    position: "relative",
    width: SHEET_WIDTH,
    height: SHEET_HEIGHT,
    background: p.paper,
    color: p.ink,
    fontFamily: TEXT,
    overflow: "hidden",
    boxSizing: "border-box",
  };

  return (
    <div
      className="sos-cert-sheet"
      data-photo-state={photo.status}
      style={root}
      role="img"
      aria-label={`${title} de ${data.studentName}${data.demo ? " (demonstração, sem validade)" : ""}`}
    >
      <style>{`
        @keyframes sos-ecg-draw-${uid} { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @media (prefers-reduced-motion: reduce) { .sos-ecg-${uid} { animation: none !important; } }
      `}</style>

      {/* Quadrícula milimetrada de ECG: linha fina a cada 1 mm, grossa a cada 5 mm. */}
      <svg
        width={SHEET_WIDTH}
        height={SHEET_HEIGHT}
        style={{ position: "absolute", inset: 0 }}
        aria-hidden
      >
        <defs>
          <pattern id={`mm-${uid}`} width={MM} height={MM} patternUnits="userSpaceOnUse">
            <path
              d={`M ${MM} 0 L 0 0 0 ${MM}`}
              fill="none"
              stroke={p.gridMinor}
              strokeWidth={0.6}
            />
          </pattern>
          <pattern id={`mm5-${uid}`} width={MM * 5} height={MM * 5} patternUnits="userSpaceOnUse">
            <rect width={MM * 5} height={MM * 5} fill={`url(#mm-${uid})`} />
            <path
              d={`M ${MM * 5} 0 L 0 0 0 ${MM * 5}`}
              fill="none"
              stroke={p.gridMajor}
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={SHEET_WIDTH} height={SHEET_HEIGHT} fill={`url(#mm5-${uid})`} />
      </svg>

      <div
        style={{
          position: "relative",
          height: "100%",
          padding: `52px ${pad}px 48px`,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Cabeçalho: marca e número do certificado */}
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img
              src="/logo_no_bg.png"
              alt=""
              width={74}
              height={37}
              style={{
                objectFit: "contain",
                filter: isFinal ? "brightness(0) invert(1)" : undefined,
              }}
            />
            <span
              style={{
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: 22,
                letterSpacing: "-0.01em",
              }}
            >
              S.O.S Saber
            </span>
          </div>
          <span style={{ fontSize: 13, color: p.muted, fontVariantNumeric: "tabular-nums" }}>
            Certificado{" "}
            <span style={{ color: p.ink, fontWeight: 700, letterSpacing: "0.02em" }}>
              {data.certificateCode}
            </span>
          </span>
        </header>

        {/* Corpo */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            paddingBottom: 12,
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: DISPLAY,
              fontWeight: 600,
              fontSize: 24,
              color: p.accent,
              letterSpacing: "-0.01em",
            }}
          >
            {title}
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 30 }}>
            <div
              style={{
                width: 124,
                height: 124,
                flex: "none",
                borderRadius: "50%",
                padding: 4,
                background: p.paper,
                boxShadow: `0 0 0 2px ${p.photoRing}`,
                boxSizing: "border-box",
              }}
            >
              {photo.src ? (
                <img
                  src={photo.src}
                  alt={`Foto de ${data.studentName}`}
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <div
                  aria-hidden
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: isFinal ? "#9E1813" : "#FBE3E1",
                    color: p.accent,
                    fontFamily: DISPLAY,
                    fontWeight: 700,
                    fontSize: 40,
                  }}
                >
                  {initialsOf(data.studentName, "SS")}
                </div>
              )}
            </div>

            <h1
              style={{
                margin: 0,
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: nameSize(data.studentName),
                lineHeight: 1.02,
                letterSpacing: "-0.015em",
                fontVariationSettings: "'opsz' 96",
                maxWidth: 820,
              }}
            >
              {data.studentName}
            </h1>
          </div>

          {/* O traçado que atravessa a folha: o elemento-assinatura do certificado. */}
          <svg
            width={SHEET_WIDTH - pad * 2}
            height={110}
            viewBox={`0 0 ${SHEET_WIDTH - pad * 2} 110`}
            style={{ display: "block", marginTop: 6, overflow: "visible" }}
            aria-hidden
          >
            <path
              className={`sos-ecg-${uid}`}
              d={trace}
              fill="none"
              stroke={p.trace}
              strokeWidth={2.4}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              style={
                animate
                  ? {
                      strokeDashoffset: 0,
                      animation: `sos-ecg-draw-${uid} 1.6s cubic-bezier(0.65, 0, 0.35, 1) both`,
                    }
                  : { strokeDashoffset: 0 }
              }
            />
          </svg>

          <p
            style={{
              margin: "8px 0 0",
              maxWidth: 700,
              textWrap: "pretty",
              fontSize: 19,
              lineHeight: 1.6,
              color: isFinal ? p.ink : "#2E3440",
            }}
          >
            {sentence}
          </p>
        </div>

        {/* Rodapé: emissão e assinatura à esquerda, verificação à direita */}
        <footer
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", gap: 56, alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: 13, color: p.muted }}>Emitido em</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                {data.completionDate}
              </div>
            </div>
            <div style={{ width: 240 }}>
              <div style={{ height: 1, background: p.ink, opacity: 0.55 }} />
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 8 }}>
                Coordenação pedagógica
              </div>
              <div style={{ fontSize: 13, color: p.muted, marginTop: 2 }}>S.O.S Saber</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Confira a autenticidade</div>
              <div
                style={{
                  fontSize: 12,
                  color: p.muted,
                  marginTop: 4,
                  lineHeight: 1.45,
                }}
              >
                <div style={{ whiteSpace: "nowrap" }}>{urlPath}</div>
                <div style={{ whiteSpace: "nowrap", color: p.ink, fontWeight: 600 }}>{urlCode}</div>
              </div>
            </div>
            <div
              style={{
                padding: 6,
                background: "#FFFFFF",
                borderRadius: 8,
                boxShadow: isFinal ? "none" : `0 0 0 1px ${p.rule}`,
                lineHeight: 0,
              }}
            >
              <CertificateQRCode value={data.verificationUrl} size={92} />
            </div>
          </div>
        </footer>
      </div>

      {data.demo && (
        // Atravessa a folha inteira para nenhum recorte ou impressão esconder a marca.
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: SHEET_WIDTH * 1.5,
            transform: "translate(-50%, -50%) rotate(-24deg)",
            padding: "18px 0",
            background: "rgba(180, 83, 9, 0.82)",
            color: "#FFFFFF",
            fontFamily: TEXT,
            fontSize: 64,
            fontWeight: 800,
            letterSpacing: "0.32em",
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          DEMONSTRAÇÃO
        </div>
      )}
    </div>
  );
}
