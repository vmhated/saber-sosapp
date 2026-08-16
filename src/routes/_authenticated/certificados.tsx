import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Award, Download, ShieldCheck, Calendar, Clock, Bookmark, User, FileText } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCertificates, useProfile, useModules } from "@/hooks/use-platform";
import { formatDate } from "@/lib/platform";
import jsPDF from "jspdf";

export const Route = createFileRoute("/_authenticated/certificados")({
  head: () => ({
    meta: [
      { title: "Certificados — S.O.S Saber" },
      { name: "description", content: "Veja e emita os certificados dos módulos concluídos em primeiros socorros." },
      { property: "og:title", content: "Certificados — S.O.S Saber" },
      { property: "og:description", content: "Certificados dos módulos concluídos." },
    ],
  }),
  component: CertificadosPage,
});

function CertificadosPage() {
  const { user } = useAuth();
  const { data: certificates, isLoading: certsLoading } = useCertificates();
  const { data: profile } = useProfile();
  const { data: modules } = useModules();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const userName = profile?.full_name ?? user?.email ?? "Aluno S.O.S Saber";

  const handleDownloadPDF = async (cert: any) => {
    setDownloadingId(cert.id);
    try {
      const moduleName = modules?.find((m) => m.id === cert.module_id)?.title ?? "Módulo Primeiros Socorros";
      
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      // Background decorative borders
      doc.setDrawColor(229, 57, 53); // Primary color red
      doc.setLineWidth(1.5);
      doc.rect(5, 5, 287, 200); // outer border
      
      doc.setDrawColor(33, 33, 33);
      doc.setLineWidth(0.5);
      doc.rect(8, 8, 281, 194); // inner border

      // Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.setTextColor(229, 57, 53);
      doc.text("S.O.S SABER", 148, 35, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text("FORMAÇÃO CONTINUADA EM PRIMEIROS SOCORROS", 148, 43, { align: "center" });

      // Title
      doc.setFont("serif", "italic");
      doc.setFontSize(32);
      doc.setTextColor(30, 30, 30);
      doc.text("Certificado de Conclusão", 148, 75, { align: "center" });

      // Body text
      doc.setFont("helvetica", "normal");
      doc.setFontSize(14);
      doc.text("Certificamos que para todos os devidos fins de direito,", 148, 95, { align: "center" });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(229, 57, 53);
      doc.text(userName, 148, 108, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(14);
      doc.setTextColor(50, 50, 50);
      doc.text(`concluiu com êxito as atividades teóricas e avaliativas do módulo`, 148, 120, { align: "center" });
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(30, 30, 30);
      doc.text(moduleName.toUpperCase(), 148, 130, { align: "center" });

      // Metrics
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(100, 100, 100);
      const formattedDate = new Date(cert.issued_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
      doc.text(`Aproveitamento: ${Number(cert.score)}% no simulado final   |   Carga horária estimada: ${Number(cert.hours)} hora(s)`, 148, 145, { align: "center" });
      doc.text(`Concluído em: ${formattedDate}`, 148, 151, { align: "center" });

      // Validation
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text(`Código de Validação: ${cert.code}`, 148, 175, { align: "center" });
      doc.text("Este certificado é emitido eletronicamente e possui caráter educativo de formação continuada.", 148, 181, { align: "center" });

      doc.save(`certificado-${cert.code.toLowerCase()}.pdf`);
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Seus Certificados"
        description="Acesse, visualize e faça o download dos certificados dos módulos que você concluiu."
      />

      {certsLoading ? (
        <div className="flex h-48 items-center justify-center">
          <p className="text-muted-foreground">Carregando seus certificados...</p>
        </div>
      ) : !certificates || certificates.length === 0 ? (
        /* Empty state */
        <div className="soft-card border border-border p-8 text-center space-y-4 max-w-md mx-auto bg-card/40 backdrop-blur-md">
          <div className="size-12 rounded-2xl bg-accent text-accent-foreground grid place-items-center mx-auto text-xl">
            🎖️
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base">Nenhum certificado emitido</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Estude os módulos, complete todas as etapas lineares das aulas e passe no simulado final (com 85% de acertos) para emitir seu certificado.
            </p>
          </div>
          <Button asChild className="rounded-full w-full">
            <Link to="/modulos">Começar a estudar</Link>
          </Button>
        </div>
      ) : (
        /* Grid of certificates */
        <div className="grid gap-6 md:grid-cols-2">
          {certificates.map((cert) => {
            const moduleName = modules?.find((m) => m.id === cert.module_id)?.title ?? "Módulo Primeiros Socorros";
            const dateStr = formatDate(cert.issued_at);

            return (
              <div
                key={cert.id}
                className="soft-card border border-border bg-card/65 backdrop-blur-md overflow-hidden flex flex-col justify-between shadow-md hover:shadow-lg transition-shadow relative"
              >
                {/* Decorative border/header */}
                <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary/50 to-primary/80" />

                <div className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 min-w-0">
                      <span className="text-[10px] font-bold text-primary uppercase tracking-[0.15em]">Certificado Digital</span>
                      <h3 className="font-extrabold text-base truncate pr-2 text-foreground leading-snug">{moduleName}</h3>
                    </div>
                    <Award className="size-8 text-primary shrink-0 opacity-80" />
                  </div>

                  <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs border-t border-b border-border py-4">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <User className="size-3.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Aluno</dt>
                        <dd className="font-bold text-foreground truncate">{userName}</dd>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Bookmark className="size-3.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Nota</dt>
                        <dd className="font-bold text-success truncate">{Number(cert.score)}% no simulado</dd>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Clock className="size-3.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Carga Horária</dt>
                        <dd className="font-bold text-foreground truncate">{Number(cert.hours)} hora(s)</dd>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Concluído em</dt>
                        <dd className="font-bold text-foreground truncate">{dateStr}</dd>
                      </div>
                    </div>
                  </dl>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Validação: <strong>{cert.code}</strong></span>
                    <span className="text-success font-semibold flex items-center gap-0.5"><ShieldCheck className="size-3.5" /> Verificado</span>
                  </div>
                </div>

                <div className="p-4 bg-muted/20 border-t border-border flex justify-end">
                  <Button
                    size="sm"
                    className="rounded-full gap-1.5 text-xs font-bold"
                    onClick={() => handleDownloadPDF(cert)}
                    disabled={downloadingId === cert.id}
                  >
                    <Download className="size-3.5" />
                    {downloadingId === cert.id ? "Baixando..." : "Baixar Certificado"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
