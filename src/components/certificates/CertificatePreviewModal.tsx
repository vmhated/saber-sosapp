import React, { useState, useRef } from "react";
import { AnyCertificateData } from "./types";
import { CertificateModule } from "./CertificateModule";
import { CertificateFinal } from "./CertificateFinal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Download,
  Share2,
  Copy,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Printer
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface CertificatePreviewModalProps {
  certificate: AnyCertificateData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CertificatePreviewModal({
  certificate,
  open,
  onOpenChange
}: CertificatePreviewModalProps) {
  const [zoomScale, setZoomScale] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const isMobile = window.innerWidth < 768;
      return isMobile ? Math.min(0.65, Math.max(0.3, (window.innerWidth - 40) / 1120)) : 0.78;
    }
    return 0.78;
  });
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const certContainerRef = useRef<HTMLDivElement | null>(null);

  const isFinal = certificate?.kind === "final";

  // Auto-calculate optimal scale when modal opens
  React.useEffect(() => {
    if (open && typeof window !== "undefined") {
      const isMobile = window.innerWidth < 768;
      const optimal = isMobile 
        ? Math.min(0.65, Math.max(0.28, (window.innerWidth - 36) / 1120))
        : 0.78;
      setZoomScale(optimal);
    }
  }, [open]);

  const handleCopyLink = () => {
    if (!certificate) return;
    navigator.clipboard.writeText(certificate.verificationUrl);
    setCopiedLink(true);
    toast.success("Link de autenticação copiado com sucesso!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShare = async () => {
    if (!certificate) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Certificado S.O.S Saber — ${certificate.studentName}`,
          text: `Confira meu certificado de ${
            isFinal ? "Formação Integral em Primeiros Socorros" : (certificate as any).moduleName
          } no S.O.S Saber!`,
          url: certificate.verificationUrl
        });
      } catch (err) {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!certificate) return;
    setIsGeneratingPDF(true);

    try {
      const targetEl = certContainerRef.current?.querySelector<HTMLElement>(".cert-render-target");
      if (!targetEl) throw new Error("Elemento do certificado não encontrado.");

      // Render directly using onclone to strip parent zoom transforms and sanitize modern CSS color functions
      const canvas = await html2canvas(targetEl, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: isFinal ? "#0A0A0C" : "#FAF8F5",
        logging: false,
        imageTimeout: 6000,
        onclone: (clonedDoc) => {
          // 1. Sanitize all <style> elements in cloned document (head and body)
          clonedDoc.querySelectorAll("style").forEach((styleEl) => {
            try {
              if (styleEl.textContent) {
                styleEl.textContent = styleEl.textContent
                  .replace(/lab\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                  .replace(/oklab\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                  .replace(/oklch\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                  .replace(/lch\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                  .replace(/color\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)");
              }
            } catch (e) {
              // ignore
            }
          });

          // 2. Sanitize all inline styles on all cloned elements
          clonedDoc.querySelectorAll("*").forEach((el) => {
            if (el instanceof HTMLElement) {
              const styleAttr = el.getAttribute("style");
              if (styleAttr && /(lab|oklab|oklch|lch|color)\(/i.test(styleAttr)) {
                el.setAttribute(
                  "style",
                  styleAttr
                    .replace(/lab\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                    .replace(/oklab\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                    .replace(/oklch\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                    .replace(/lch\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                    .replace(/color\([^)]+\)/gi, "rgba(24, 24, 27, 0.95)")
                );
              }
            }
          });

          // 3. Isolate .cert-render-target in a clean viewport container
          const target = clonedDoc.querySelector<HTMLElement>(".cert-render-target");
          if (target) {
            target.style.transform = "none";
            target.style.position = "static";
          }
        },
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [canvas.width, canvas.height]
      });

      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      const safeCode = certificate.certificateCode.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
      pdf.save(`certificado-sos-saber-${safeCode}.pdf`);

      toast.success("Download do certificado concluído com sucesso!");
    } catch (err: any) {
      console.error("PDF export error:", err);
      toast.error(`Erro ao gerar o PDF: ${err?.message || "Falha na conversão de imagem."}`);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <Dialog open={open && !!certificate} onOpenChange={onOpenChange}>
      {certificate && (
        <DialogContent className="max-w-[96vw] sm:max-w-6xl h-[94vh] flex flex-col p-0 overflow-hidden bg-stone-950 border-stone-800 text-white rounded-3xl backdrop-blur-2xl shadow-2xl">
          {/* Top Floating Control Bar */}
          <DialogHeader className="px-6 py-4 border-b border-white/10 flex flex-row items-center justify-between gap-4 shrink-0 bg-stone-950/80">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-[#E53935]/20 border border-[#E53935]/40 flex items-center justify-center text-[#E53935]">
                <ShieldCheck className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  {isFinal ? "Certificado de Formação Master" : (certificate as any).moduleName}
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-400 font-mono">
                  {certificate.certificateCode} • Emitido em {certificate.completionDate}
                </DialogDescription>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex items-center gap-2">
              {/* Zoom Controls */}
              <div className="hidden sm:flex items-center bg-white/5 border border-white/10 rounded-full px-2 py-1 gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setZoomScale((prev) => Math.max(0.35, prev - 0.1))}
                  className="size-7 rounded-full text-white/70 hover:text-white hover:bg-white/10"
                  title="Reduzir zoom"
                >
                  <ZoomOut className="size-3.5" />
                </Button>
                <span className="text-[11px] font-mono font-bold w-12 text-center text-white/90">
                  {Math.round(zoomScale * 100)}%
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setZoomScale((prev) => Math.min(1.2, prev + 0.1))}
                  className="size-7 rounded-full text-white/70 hover:text-white hover:bg-white/10"
                  title="Aumentar zoom"
                >
                  <ZoomIn className="size-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setZoomScale(0.78)}
                  className="size-7 rounded-full text-white/70 hover:text-white hover:bg-white/10"
                  title="Ajustar à tela"
                >
                  <Maximize2 className="size-3.5" />
                </Button>
              </div>

              {/* Link Copy */}
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopyLink}
                className="rounded-full border-white/15 text-xs font-semibold gap-1.5 h-8 hover:bg-white/10 text-white"
              >
                {copiedLink ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                <span className="hidden md:inline">{copiedLink ? "Copiado!" : "Copiar Link"}</span>
              </Button>

              {/* Share */}
              <Button
                size="sm"
                variant="outline"
                onClick={handleShare}
                className="rounded-full border-white/15 text-xs font-semibold gap-1.5 h-8 hover:bg-white/10 text-white"
              >
                <Share2 className="size-3.5" />
                <span className="hidden md:inline">Compartilhar</span>
              </Button>

              {/* Print / Save PDF Native */}
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrint}
                className="rounded-full border-white/15 text-xs font-semibold gap-1.5 h-8 hover:bg-white/10 text-white"
                title="Imprimir ou Salvar em PDF via Navegador"
              >
                <Printer className="size-3.5" />
                <span className="hidden md:inline">Imprimir</span>
              </Button>

              {/* Download PDF */}
              <Button
                size="sm"
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="rounded-full bg-[#E53935] hover:bg-[#E53935]/90 text-white text-xs font-bold gap-1.5 h-8 px-3 sm:px-4 shadow-lg shadow-[#E53935]/25 shrink-0"
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" /> <span className="hidden xs:inline">Gerando...</span>
                  </>
                ) : (
                  <>
                    <Download className="size-3.5" /> <span>Baixar PDF</span>
                  </>
                )}
              </Button>
            </div>
          </DialogHeader>

          {/* Scrollable Stage Viewport with responsive scaling */}
          <div
            ref={certContainerRef}
            className="flex-1 overflow-auto bg-[#070709] p-3 sm:p-6 md:p-8 flex items-start justify-center scrollbar-thin scrollbar-thumb-white/10"
          >
            <div
              className="transition-transform duration-200 ease-out origin-top flex items-center justify-center shrink-0 rounded-2xl"
              style={{
                transform: `scale(${zoomScale})`,
                marginBottom: `${Math.max(0, (1 - zoomScale) * -160)}px`
              }}
            >
              <div className="cert-render-target">
                {isFinal ? (
                  <CertificateFinal data={certificate as any} />
                ) : (
                  <CertificateModule data={certificate as any} />
                )}
              </div>
            </div>
          </div>

          {/* Bottom helper bar for mobile / validation */}
          <div className="px-6 py-3 border-t border-white/10 bg-stone-950 flex flex-wrap items-center justify-between text-xs text-stone-400 gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <span className="inline-block size-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Documento Oficial com Chave Criptográfica & Registro Público</span>
            </div>

            <a
              href={certificate.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[#E53935] hover:underline font-semibold"
            >
              Abrir página de validação pública <ExternalLink className="size-3" />
            </a>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
