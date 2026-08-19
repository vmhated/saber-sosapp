import jsPDF from "jspdf";

/**
 * Converts an image URL to a base64 Data URL to avoid cross-origin canvas tainting.
 */
async function toDataURL(url: string): Promise<string> {
  try {
    const res = await fetch(url, { mode: "cors" });
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    return url; // fallback to original
  }
}

/**
 * High-definition browser-native DOM to PDF exporter.
 * Uses SVG foreignObject rasterization with jsPDF, fully compatible with
 * modern CSS Color Module Level 4 (lab, oklch, oklab, color()), Tailwind v4,
 * and high-resolution vector elements without html2canvas parsing errors.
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

  // 1. Deep clone element to avoid mutating original DOM
  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.transform = "none";
  clone.style.position = "static";
  clone.style.margin = "0";
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.boxSizing = "border-box";

  // 2. Inline all <img> sources as base64 to ensure canvas is not tainted
  const images = clone.querySelectorAll<HTMLImageElement>("img");
  await Promise.all(
    Array.from(images).map(async (img) => {
      const src = img.getAttribute("src");
      if (src && !src.startsWith("data:")) {
        try {
          const base64 = await toDataURL(src);
          img.setAttribute("src", base64);
        } catch (e) {
          // keep original
        }
      }
    })
  );

  // 3. Collect all document stylesheets
  let combinedCss = "";
  for (let i = 0; i < document.styleSheets.length; i++) {
    const sheet = document.styleSheets[i];
    try {
      if (sheet.cssRules) {
        for (let j = 0; j < sheet.cssRules.length; j++) {
          combinedCss += sheet.cssRules[j].cssText + "\n";
        }
      }
    } catch (e) {
      // Ignore cross-origin stylesheet access restrictions
    }
  }

  // 4. Construct high-fidelity SVG foreignObject container
  const serializedHtml = new XMLSerializer().serializeToString(clone);
  const svgDoc = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width: ${width}px; height: ${height}px; background-color: ${backgroundColor};">
          <style>
            ${combinedCss}
          </style>
          ${serializedHtml}
        </div>
      </foreignObject>
    </svg>
  `;

  // 5. Render SVG to Image and draw on high-res 2x Canvas
  const blob = new Blob([svgDoc], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const img = new Image();
  img.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (e) => reject(new Error("Falha ao renderizar a imagem vetorial do certificado."));
    img.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível inicializar o contexto 2D do Canvas.");

  // Fill canvas background
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw high-resolution certificate frame
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);

  // 6. Generate crisp landscape PDF with jsPDF
  const imgData = canvas.toDataURL("image/png", 1.0);
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [width, height],
    compress: true,
  });

  pdf.addImage(imgData, "PNG", 0, 0, width, height);
  pdf.save(fileName);
}
