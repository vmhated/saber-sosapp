import { domToCanvas } from "modern-screenshot";
import jsPDF from "jspdf";
import { SHEET_HEIGHT, SHEET_WIDTH } from "@/components/certificates/CertificateSheet";

/** Espera fontes e a foto do aluno terminarem de carregar antes de capturar. */
async function waitUntilReady(sheet: HTMLElement, timeoutMs = 8000) {
  const started = Date.now();
  while (sheet.dataset.photoState === "loading" && Date.now() - started < timeoutMs) {
    await new Promise((r) => setTimeout(r, 100));
  }
  await document.fonts.ready;
  await Promise.all(
    Array.from(sheet.querySelectorAll("img")).map((img) =>
      img.complete ? Promise.resolve() : img.decode().catch(() => undefined),
    ),
  );
}

/**
 * Captura a folha pelo próprio renderizador do navegador (SVG foreignObject).
 * Diferente do html2canvas, isso aceita as cores oklch/lab do Tailwind v4 e as fontes web.
 */
async function renderSheet(sheet: HTMLElement, scale: number): Promise<HTMLCanvasElement> {
  await waitUntilReady(sheet);
  return domToCanvas(sheet, {
    scale,
    width: SHEET_WIDTH,
    height: SHEET_HEIGHT,
    // A folha é exibida reduzida no modal; a captura precisa do tamanho real.
    style: { transform: "none", margin: "0" },
  });
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PDF A4 paisagem, pronto para imprimir. */
export async function downloadCertificatePdf(sheet: HTMLElement, fileName: string) {
  const canvas = await renderSheet(sheet, 3);
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: fileName.replace(/\.pdf$/, ""), creator: "S.O.S Saber" });
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, 297, 210, undefined, "FAST");
  pdf.save(fileName);
}

/** Imagem PNG, boa para compartilhar em redes e no LinkedIn. */
export async function downloadCertificatePng(sheet: HTMLElement, fileName: string) {
  const canvas = await renderSheet(sheet, 2);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Não foi possível gerar a imagem do certificado.");
  saveBlob(blob, fileName);
}

export function certificateFileName(code: string, ext: "pdf" | "png") {
  const safe = code.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  return `certificado-sos-saber-${safe}.${ext}`;
}
