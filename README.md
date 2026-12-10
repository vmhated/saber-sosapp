# 🚑 S.O.S Saber — Domine os Primeiros Socorros com Excelência

[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-purple?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase)](https://supabase.com/)
[![Deploy Lovable](https://img.shields.io/badge/Live_App-saber--sosapp.lovable.app-red)](https://saber-sosapp.lovable.app)

O **S.O.S Saber** é uma plataforma educacional de elite voltada para a capacitação, treinamento e consulta rápida em **Primeiros Socorros e Atendimento Pré-Hospitalar (APH)**. Combinando uma metodologia didática estruturada, simulados práticos, emissão de certificados verificáveis e gamificação, o sistema transforma conhecimento técnico em ação imediata para salvar vidas.

🌐 **Acesse a aplicação em produção:** [https://saber-sosapp.lovable.app](https://saber-sosapp.lovable.app)

---

## 🌟 Principais Funcionalidades

### 🚨 Central de Emergência & Guia Rápido

- **Acesso Rápido a Procedimentos Críticos:** Guias práticos para intervenções imediatas em situações de Parada Cardíaca (RCP), Engasgos (Manobra de Heimlich), Hemorragias, Queimaduras, Convulsões e Traumas.
- **Discagem Direta para Serviços de Emergência:** Atalhos e orientações para **SAMU (192)**, **Bombeiros (193)** e **Polícia Militar (190)**.
- **Busca Inteligente:** Motor de busca global para localizar rapidamente aulas, módulos, procedimentos e protocolos de socorro.

### 📚 Trilha de Aprendizagem Progressiva

- **Módulos Estruturados:** Do suporte básico de vida (SBV) ao atendimento de emergências clínicas e suporte ao trauma.
- **Conteúdo Didático Rico:** Aulas com materiais em PDF interativos, ilustrações anatômicas de alta definição e suporte a vídeos explicativos.
- **Desbloqueio Sequencial:** O aluno progride conforme conclui as etapas teóricas e práticas da formação.

### 📝 Simulados e Avaliações

- **Avaliações por Módulo:** Questões de múltipla escolha para fixação e validação do conhecimento.
- **Critério de Aprovação Rigoroso:** Exigência de 85% de acertos para conclusão do módulo e liberação do certificado correspondente.
- **Feedback Imediato:** Revisão de respostas e explicações didáticas.

### 🎓 Certificação Digital Verificável

- **Geração Automática em PDF:** Certificados emitidos após a conclusão dos módulos com dados completos do aluno e carga horária.
- **Validação por QR Code & Código Verificador:** Sistema público de validação de autenticidade (`/certificados/validar/:code`).

### 🎮 Gamificação & Painel do Aluno

- **Sistema de Níveis & XP:** Recompensas em pontos de experiência por aulas concluídas e simulados realizados.
- **Ofensiva Diária (Streaks):** Estímulo à constância nos estudos com contagem de dias seguidos de atividade.
- **Conquistas e Medalhas:** Reconhecimento de marcos atingidos na plataforma.
- **Estatísticas de Estudo:** Métricas de tempo dedicado, aulas concluídas e taxa de aproveitamento.

### 🛡️ Painel Administrativo Completo

- **Gestão de Conteúdo:** Criação, edição e publicação de módulos, aulas, PDFs, ilustrações e questões de simulados com editor de texto rico (Tiptap).
- **Gestão de Usuários e Permissões:** Controle de papéis (Estudante, Instrutor, Administrador) e sistema de convites.
- **Logs de Auditoria & Histórico de Alterações:** Rastreamento de modificações em conteúdos e ações administrativas.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend & Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Roteamento & SSR:** [TanStack Start](https://tanstack.com/start) / [TanStack Router](https://tanstack.com/router)
- **Gerenciamento de Estado & Requisições:** [TanStack Query (React Query)](https://tanstack.com/query)
- **Estilização & Componentes:** [Tailwind CSS v4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide React](https://lucide.dev/)
- **Animações & Efeitos:** [Framer Motion](https://www.framer.com/motion/), [GSAP (GreenSock)](https://gsap.com/), [Lenis Scroll](https://lenis.darkroom.engineering/)
- **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL, Supabase Auth, Storage e Row Level Security)
- **Geração de Documentos:** [jsPDF](https://github.com/parallax/jsPDF) & [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable)
- **Editor Rico:** [Tiptap](https://tiptap.dev/)
- **Ferramentas de Build & Testes:** [Vite](https://vitejs.dev/), [Vitest](https://vitest.dev/), [ESLint](https://eslint.org/), [Prettier](https://prettier.io/)

---

## 📁 Estrutura de Pastas

```text
saber-sosapp/
├── public/                 # Favicons, logotipos e manifest PWA
├── src/
│   ├── assets/             # Imagens e recursos estáticos
│   ├── components/         # Componentes reutilizáveis
│   │   ├── admin/          # Componentes do painel administrativo
│   │   ├── certificates/   # Visualização e emissão de certificados
│   │   ├── consulta/       # Busca e central de emergência
│   │   ├── dashboard/      # Cards, estatísticas e gamificação
│   │   ├── notifications/  # Central de notificações
│   │   ├── profile/        # Gestão de perfil e conquistas
│   │   └── ui/             # Componentes de UI (botões, modais, inputs, etc.)
│   ├── hooks/              # Custom hooks (autenticação, tema, progresso, etc.)
│   ├── integrations/       # Configuração e cliente Supabase
│   ├── lib/                # Funções utilitárias e queries
│   ├── routes/             # Rotas da aplicação (TanStack Router)
│   │   ├── _authenticated/ # Rotas protegidas (Dashboard, Perfil, Certificados, Admin)
│   │   ├── index.tsx       # Landing page institucional
│   │   ├── consulta.index.tsx # Central de emergência e busca rápida
│   │   ├── modulos.*.tsx   # Visualização de módulos, aulas e simulados
│   │   └── certificados.validar.$code.tsx # Validador público de certificados
│   ├── styles.css          # Configurações de cores, temas e utilitários CSS
│   └── start.ts / router.tsx # Inicialização do roteador e TanStack Start
└── supabase/               # Migrações e configurações do Supabase
```

---

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos

- [Node.js](https://nodejs.org/) (versão 18 ou superior) ou [Bun](https://bun.sh/)
- Gerenciador de pacotes (`npm`, `yarn` ou `bun`)

### 1. Clonar o repositório

```bash
git clone https://github.com/seu-usuario/saber-sosapp.git
cd saber-sosapp-main
```

### 2. Instalar as dependências

```bash
npm install
# ou
bun install
```

### 3. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto (ou edite o existente) com as seguintes credenciais do Supabase:

```env
VITE_SUPABASE_URL="https://seu-projeto.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="sua-chave-publica-supabase"
VITE_SUPABASE_PROJECT_ID="seu-id-de-projeto"
```

### 4. Iniciar o servidor de desenvolvimento

```bash
npm run dev
# ou
bun dev
```

Acesse a aplicação no navegador em `http://localhost:5173` (ou porta indicada no terminal).

---

## 📜 Scripts Disponíveis

| Comando           | Descrição                                 |
| :---------------- | :---------------------------------------- |
| `npm run dev`     | Inicia o servidor de desenvolvimento Vite |
| `npm run build`   | Compila a aplicação para produção         |
| `npm run preview` | Visualiza o build de produção localmente  |
| `npm run test`    | Executa a suíte de testes com Vitest      |
| `npm run lint`    | Executa o linter ESLint                   |
| `npm run format`  | Formata o código com Prettier             |

---

## 🔒 Segurança e Autenticação

- Autenticação de usuários via **Supabase Auth**.
- Proteção de rotas baseada em papéis com **Row-Level Security (RLS)** no PostgreSQL.
- Validação e sanitização de dados com **Zod** e **DOMPurify**.

---

## 📄 Licença

Este projeto é desenvolvido para fins educacionais e de capacitação em saúde e primeiros socorros. Todos os direitos reservados à equipe **S.O.S Saber**.
