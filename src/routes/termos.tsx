import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

const URL = "https://saber-sosapp.lovable.app/termos";

export const Route = createFileRoute("/termos")({
  // A legal page, not an entry page: kept out of public/sitemap.xml.
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Termos de Uso | S.O.S Saber" },
      {
        name: "description",
        content:
          "Regras de uso do S.O.S Saber: conta, aulas, simulados, certificados e limites do conteúdo educativo de primeiros socorros.",
      },
      { property: "og:title", content: "Termos de Uso | S.O.S Saber" },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: TermsPage,
});

const SECTIONS: LegalSection[] = [
  {
    id: "servico",
    title: "O que é o S.O.S Saber",
    body: (
      <>
        <p>
          O S.O.S Saber é uma plataforma on-line de ensino de primeiros socorros. Ela oferece
          módulos com aulas em vídeo e atividades, simulados, certificados por módulo e uma
          biblioteca de consulta com telefones de emergência.
        </p>
        <p>
          Ao criar uma conta ou usar a plataforma, você concorda com estes Termos e com a{" "}
          <Link to="/privacidade" className="font-semibold text-primary hover:underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: "carater-educativo",
    title: "Conteúdo educativo, não atendimento médico",
    body: (
      <>
        <p>
          Todo o conteúdo tem caráter educativo e informativo. Ele não substitui atendimento médico,
          treinamento prático presencial nem cursos que habilitam profissionalmente.
        </p>
        <p className="rounded-xl bg-primary/10 p-4 font-semibold text-foreground">
          Em uma emergência, ligue para o SAMU (192), os Bombeiros (193) ou a Polícia (190) antes de
          qualquer consulta à plataforma.
        </p>
      </>
    ),
  },
  {
    id: "conta",
    title: "Sua conta",
    body: (
      <ul>
        <li>Informe seu nome verdadeiro: é ele que aparece nos certificados.</li>
        <li>
          A conta é pessoal. Não compartilhe sua senha nem deixe outra pessoa estudar por você.
        </li>
        <li>Você é responsável pelo que for feito com a sua conta.</li>
      </ul>
    ),
  },
  {
    id: "regras",
    title: "Regras de uso",
    body: (
      <>
        <p>Não é permitido:</p>
        <ul>
          <li>tentar burlar o progresso das aulas, os simulados ou o desbloqueio dos módulos;</li>
          <li>falsificar, alterar ou vender certificados;</li>
          <li>copiar e redistribuir o conteúdo da plataforma sem autorização;</li>
          <li>usar a plataforma para fins ilegais ou para atrapalhar outras pessoas.</li>
        </ul>
        <p>
          Se uma dessas regras for descumprida, a conta pode ser suspensa ou encerrada, e os
          certificados obtidos de forma irregular podem ser revogados.
        </p>
      </>
    ),
  },
  {
    id: "certificados",
    title: "Certificados",
    body: (
      <>
        <p>
          O certificado de um módulo é emitido quando você conclui todas as aulas e acerta pelo
          menos 85% do simulado. Ele atesta a conclusão do módulo on-line no S.O.S Saber.
        </p>
        <p>
          Cada certificado tem um código e um QR Code. Qualquer pessoa com o código pode conferir,
          na página de validação, seu nome, sua foto, o módulo concluído, a nota e o tempo de
          estudo. Um certificado revogado aparece como revogado, com a data e o motivo.
        </p>
      </>
    ),
  },
  {
    id: "propriedade",
    title: "Conteúdo e marca",
    body: (
      <p>
        Os textos, atividades, simulados, a marca e o visual do S.O.S Saber pertencem à plataforma.
        Vídeos e materiais de terceiros usados nas aulas continuam pertencendo aos seus autores, e
        as diretrizes citadas na biblioteca pertencem às entidades que as publicaram.
      </p>
    ),
  },
  {
    id: "limites",
    title: "Limites de responsabilidade",
    body: (
      <p>
        Procuramos manter o conteúdo correto e de acordo com as diretrizes oficiais de primeiros
        socorros, mas as recomendações mudam com o tempo. A plataforma pode passar por manutenção ou
        ficar fora do ar, e não garantimos que estará disponível o tempo todo.
      </p>
    ),
  },
  {
    id: "alteracoes",
    title: "Mudanças nestes Termos",
    body: (
      <p>
        Podemos atualizar estes Termos. A data da última atualização fica no topo da página. Estes
        Termos seguem as leis brasileiras.
      </p>
    ),
  },
];

function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      description="As regras para usar o S.O.S Saber: sua conta, os certificados e o que o conteúdo educativo pode e não pode substituir."
      sections={SECTIONS}
    />
  );
}
