import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

const URL = "https://saber-sosapp.lovable.app/privacidade";

export const Route = createFileRoute("/privacidade")({
  // A legal page, not an entry page: kept out of public/sitemap.xml.
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Política de Privacidade | S.O.S Saber" },
      {
        name: "description",
        content:
          "Quais dados o S.O.S Saber coleta, para que usa, o que aparece no certificado e como exercer seus direitos pela LGPD.",
      },
      { property: "og:title", content: "Política de Privacidade | S.O.S Saber" },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: PrivacyPage,
});

const SECTIONS: LegalSection[] = [
  {
    id: "dados",
    title: "Quais dados coletamos",
    body: (
      <ul>
        <li>
          <strong>Conta:</strong> nome, e-mail e senha (guardada de forma criptografada). Se você
          entrar com o Google, recebemos seu nome, e-mail e foto da conta Google.
        </li>
        <li>
          <strong>Perfil:</strong> foto e cidade de referência, se você decidir informar.
        </li>
        <li>
          <strong>Estudo:</strong> aulas e etapas concluídas, tempo assistido, respostas e notas dos
          simulados, pontos de experiência, nível, dias seguidos de estudo, conquistas e conteúdos
          acessados.
        </li>
        <li>
          <strong>Certificados:</strong> nome, foto, módulo, nota, tempo de estudo, data e código de
          validação.
        </li>
        <li>
          <strong>No seu navegador:</strong> preferências como o tema claro ou escuro e arquivos que
          permitem abrir a biblioteca sem internet.
        </li>
      </ul>
    ),
  },
  {
    id: "localizacao",
    title: "Localização",
    body: (
      <p>
        Só pedimos sua localização quando você toca em “Encontrar unidades 24h”. Ela é usada para
        abrir o Google Maps já na sua região e não é guardada pelo S.O.S Saber. Se você negar a
        permissão, o mapa abre com uma busca geral.
      </p>
    ),
  },
  {
    id: "uso",
    title: "Para que usamos os dados",
    body: (
      <ul>
        <li>criar e manter sua conta;</li>
        <li>liberar os módulos em sequência e mostrar seu progresso;</li>
        <li>emitir certificados e permitir que qualquer pessoa confira se são verdadeiros;</li>
        <li>entender quais conteúdos são mais usados, para melhorar as aulas;</li>
        <li>manter a plataforma segura e evitar fraudes nos simulados e certificados.</li>
      </ul>
    ),
  },
  {
    id: "bases-legais",
    title: "Bases legais (LGPD)",
    body: (
      <p>
        Tratamos os dados de conta, estudo e certificados para prestar o serviço que você pediu
        (art. 7º, V, da Lei 13.709/2018). A foto e a localização dependem do seu consentimento, que
        você pode retirar a qualquer momento. Dados de segurança e de uso dos conteúdos são tratados
        com base no legítimo interesse de manter e melhorar a plataforma.
      </p>
    ),
  },
  {
    id: "publico",
    title: "O que fica público",
    body: (
      <p>
        Seu perfil não é público. A única exceção é a página de validação de certificado: quem tiver
        o código ou o QR Code do seu certificado vê seu nome, sua foto, o módulo, a nota, o tempo de
        estudo e se o certificado continua válido.
      </p>
    ),
  },
  {
    id: "compartilhamento",
    title: "Com quem compartilhamos",
    body: (
      <>
        <p>
          Não vendemos seus dados. Eles passam apenas pelos serviços necessários para a plataforma
          funcionar:
        </p>
        <ul>
          <li>provedores de hospedagem, banco de dados e autenticação;</li>
          <li>Google, se você entrar com a conta Google ou abrir a busca de unidades no mapa;</li>
          <li>
            YouTube, que exibe os vídeos das aulas e segue a política de privacidade do Google.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "seguranca",
    title: "Segurança e prazo de guarda",
    body: (
      <p>
        A conexão com a plataforma é criptografada, e cada conta só acessa os próprios dados de
        estudo. Guardamos os dados enquanto sua conta existir e, no caso dos certificados, enquanto
        forem necessários para que possam ser validados.
      </p>
    ),
  },
  {
    id: "direitos",
    title: "Seus direitos",
    body: (
      <>
        <p>
          Pela LGPD, você pode pedir acesso aos seus dados, correção, exclusão, portabilidade,
          informações sobre o compartilhamento e a retirada do consentimento.
        </p>
        <p>
          Nome, foto e cidade podem ser corrigidos a qualquer momento na página{" "}
          <Link to="/perfil" className="font-semibold text-primary hover:underline">
            Perfil
          </Link>
          . Para os demais pedidos, como excluir a conta, fale com a equipe do S.O.S Saber.
        </p>
      </>
    ),
  },
  {
    id: "menores",
    title: "Menores de idade",
    body: (
      <p>
        Se você tem menos de 18 anos, use a plataforma com o conhecimento de seus pais ou
        responsáveis.
      </p>
    ),
  },
  {
    id: "alteracoes",
    title: "Mudanças nesta Política",
    body: (
      <p>
        Podemos atualizar esta Política. A data da última atualização fica no topo da página.
      </p>
    ),
  },
];

function PrivacyPage() {
  return (
    <LegalPage
      title="Política de Privacidade"
      description="Quais dados o S.O.S Saber coleta, para que usa e como você controla suas informações."
      sections={SECTIONS}
    />
  );
}
