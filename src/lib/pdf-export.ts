import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/**
 * High-definition certificate to PDF exporter with complete CSS sanitization
 * and graceful native print fallback.
 */
export async function exportCertificateToPdf({
  element,
  fileName = "certificado-sos-saber.pdf",
  backgroundColor = "#FAF8F5",
  scale = 2,
}: {
  element: HTMLElement;
  fileName?: string;
  backgroundColor?: string;
  scale?: number;
}): Promise<void> {
  const width = 1120;
  const height = 792;

  try {
    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor,
      logging: false,
      imageTimeout: 10000,
      onclone: (clonedDoc) => {
        // 1. Remove all linked external stylesheets that might contain unsupported modern color spaces
        clonedDoc.querySelectorAll("link[rel='stylesheet']").forEach((link) => {
          try {
            link.remove();
          } catch (e) {
            // ignore
          }
        });

        // 2. Sanitize all <style> tags in cloned document (head and body)
        clonedDoc.querySelectorAll("style").forEach((styleEl) => {
          try {
            if (styleEl.textContent) {
              styleEl.textContent = styleEl.textContent
                .replace(/oklch\([^)]*\)/gi, "#18181b")
                .replace(/oklab\([^)]*\)/gi, "#18181b")
                .replace(/lab\([^)]*\)/gi, "#18181b")
                .replace(/lch\([^)]*\)/gi, "#18181b")
                .replace(/color\([^)]*\)/gi, "#18181b")
                .replace(/color-mix\([^)]*\)/gi, "#18181b");
            }
          } catch (e) {
            // ignore
          }
        });

        // 3. Reset transforms and ensure clean container layout in cloned DOM
        const target = clonedDoc.querySelector<HTMLElement>(".cert-render-target");
        if (target) {
          target.style.transform = "none";
          target.style.position = "static";
          target.style.margin = "0";
          target.style.width = `${width}px`;
          target.style.height = `${height}px`;
        }
      },
    });

    const imgData = canvas.toDataURL("image/png", 1.0);
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "px",
      format: [width, height],
      compress: true,
    });

    pdf.addImage(imgData, "PNG", 0, 0, width, height);
    pdf.save(fileName);
  } catch (err: any) {
    console.error("PDF generation fallback trigger:", err);
    // Fallback: trigger native print / save as PDF dialog
    window.print();
    throw new Error(
      "Não foi possível converter automaticamente em imagem. A janela de impressão nativa foi aberta para Salvar em PDF.",
    );
  }
}
