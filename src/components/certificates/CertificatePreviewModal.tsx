import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, ImageDown, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CertificateSheet, SHEET_HEIGHT, SHEET_WIDTH } from "./CertificateSheet";
import type { AnyCertificateData } from "./types";

interface CertificatePreviewModalProps {
  certificate: AnyCertificateData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toolButton =
  "h-9 rounded-full border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white text-xs font-semibold gap-1.5";

export function CertificatePreviewModal({
  certificate,
  open,
  onOpenChange,
}: CertificatePreviewModalProps) {
  const sheetHostRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.6);
  const [busy, setBusy] = useState<"pdf" | "png" | null>(null);
  const [copied, setCopied] = useState(false);

  // Ajusta a folha à largura e à altura disponíveis. O palco é guardado por callback ref
  // porque o conteúdo do Dialog monta depois do primeiro render.
  useEffect(() => {
    if (!stage) return;
    const fit = () => {
      const w = stage.clientWidth - 32;
      const h = stage.clientHeight - 32;
      setScale(Math.max(0.2, Math.min(1, w / SHEET_WIDTH, h / SHEET_HEIGHT)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [stage]);

  if (!certificate) return null;

  const title =
    certificate.kind === "final"
      ? "Formação completa em primeiros socorros"
      : certificate.moduleName;

  const sheetElement = () =>
    sheetHostRef.current?.querySelector<HTMLElement>(".sos-cert-sheet") ?? null;

  async function handleDownload(format: "pdf" | "png") {
    const sheet = sheetElement();
    if (!sheet || !certificate) return;
    setBusy(format);
    try {
      // Loaded on demand so jsPDF and the screenshot library (~600 KB) stay out of
      // the certificate pages until the visitor actually downloads a file.
      const { certificateFileName, downloadCertificatePdf, downloadCertificatePng } =
        await import("@/lib/certificate-export");
      const name = certificateFileName(certificate.certificateCode, format);
      if (format === "pdf") await downloadCertificatePdf(sheet, name);
      else await downloadCertificatePng(sheet, name);
      toast.success(format === "pdf" ? "PDF baixado." : "Imagem baixada.");
    } catch (err) {
      console.error("certificate export", err);
      toast.error("Não foi possível gerar o arquivo. Recarregue a página e tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function handleCopyLink() {
    if (!certificate) return;
    try {
      await navigator.clipboard.writeText(certificate.verificationUrl);
      setCopied(true);
      toast.success("Link de verificação copiado.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  async function handleShare() {
    if (!certificate) return;
    if (!navigator.share) return handleCopyLink();
    try {
      await navigator.share({
        title: `Certificado S.O.S Saber de ${certificate.studentName}`,
        text: `Concluí ${certificate.kind === "final" ? "a formação completa em primeiros socorros" : `o módulo ${certificate.moduleName}`} no S.O.S Saber.`,
        url: certificate.verificationUrl,
      });
    } catch {
      // compartilhamento cancelado
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[96vw] sm:max-w-6xl h-[92vh] flex flex-col gap-0 p-0 overflow-hidden bg-[#15171C] border-white/10 text-white rounded-3xl">
        <DialogHeader className="px-5 sm:px-6 py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0 shrink-0 pr-12 sm:pr-14">
          <div className="min-w-0 text-left">
            <DialogTitle className="text-base font-bold text-white truncate">{title}</DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {certificate.certificateCode}, emitido em {certificate.completionDate}
            </DialogDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleCopyLink} className={toolButton}>
              {copied ? (
                <Check className="size-3.5 text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied ? "Copiado" : "Copiar link"}
            </Button>
            <Button size="sm" variant="outline" onClick={handleShare} className={toolButton}>
              <Share2 className="size-3.5" /> Compartilhar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleDownload("png")}
              disabled={busy !== null}
              className={toolButton}
            >
              <ImageDown className="size-3.5" />
              {busy === "png" ? "Gerando…" : "Baixar imagem"}
            </Button>
            <Button
              size="sm"
              onClick={() => handleDownload("pdf")}
              disabled={busy !== null}
              className="h-9 rounded-full bg-[#E53935] hover:bg-[#C8231B] text-white text-xs font-bold gap-1.5 px-4"
            >
              <Download className="size-3.5" />
              {busy === "pdf" ? "Gerando PDF…" : "Baixar PDF"}
            </Button>
          </div>
        </DialogHeader>

        <div
          ref={setStage}
          className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-4 bg-[#0E1014]"
        >
          <div
            style={{ width: SHEET_WIDTH * scale, height: SHEET_HEIGHT * scale }}
            className="shrink-0 rounded-md shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden"
          >
            <div
              ref={sheetHostRef}
              style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
            >
              <CertificateSheet data={certificate} />
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60 shrink-0">
          <span>Qualquer pessoa com o link ou o QR code pode confirmar este certificado.</span>
          <a
            href={certificate.verificationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#FF6B66] hover:underline"
          >
            Abrir página de verificação <ExternalLink className="size-3" />
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
