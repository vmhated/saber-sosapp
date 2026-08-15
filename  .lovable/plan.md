# Plano de Correção: CMS Educacional - Edição de Aulas

O objetivo é diagnosticar e corrigir o fluxo de edição de aulas no CMS Educacional do S.O.S Saber, garantindo estabilidade, persistência de dados e uma interface de edição completa e responsiva para Super Admins.

## Diagnóstico

1. **Rota Inexistente**: Identifiquei que o `EditContentButton` aponta para `/admin/modules/${moduleId}/lessons/${lessonId}/edit`, mas o arquivo de rota correspondente não existe no sistema de arquivos, causando falha na navegação ou erro 404.
2. **Falta de Componentes de Edição**: Não existem componentes de formulário específicos para editar detalhes da aula (vídeo, situações, atividades, referências).
3. **Estado Inicial**: O formulário de edição de módulos (`modules.$moduleId.edit.tsx`) já possui uma lista de aulas, mas falta a interface de mergulho profundo para o conteúdo de cada aula.

## Implementação

### 1. Infraestrutura de Rotas e Segurança
- Criar o arquivo de rota: `src/routes/_authenticated/admin/modules.$moduleId.lessons.$lessonId.edit.tsx`.
- Implementar proteção `ensureSuperAdmin` no servidor (via `cms.functions.ts`) e verificação de `isSuperAdmin` no frontend.
- Adicionar estados de `Loading`, `Error` (404 ou 403) e `Empty`.

### 2. Formulário de Edição de Aula
Implementar um editor dividido em seções funcionais:
- **Informações Básicas**: Título, slug, descrição e status (draft/published).
- **Conteúdo Principal**:
  - **Vídeo**: Integração com YouTube, preview, duração e substituição/remoção.
  - **Texto (Markdown/Rich Text)**: Editor para o corpo da aula (`content_md`).
  - **PDF**: Visualização do arquivo atual e campo para nova URL.
- **Estruturas Avançadas**:
  - **Situações Práticas**: Lista editável de cenários (imagem, pontos interativos, explicação).
  - **Atividades/Quizzes**: Editor de perguntas e opções (somente para super admins).
  - **Referências**: Lista de fontes científicas vinculadas.
- **Configurações**: Ordem (`order_index`) e obrigatoriedade de passos.

### 3. Persistência e Estabilidade
- Utilizar `useServerFn` para as operações de salvamento.
- Implementar **Updates Parciais**: Garantir que alterar o vídeo não resete o texto ou o PDF.
- Adicionar aviso de "Alterações não salvas" ao tentar sair sem salvar.
- Feedback visual de "Salvando..." e "✓ Alterações salvas".

### 4. Interface e Experiência (UX)
- Layout responsivo (Desktop com painéis, Mobile adaptado).
- Skeletons de carregamento para evitar saltos de layout (layout shift).
- Visualização rápida ("Preview como aluno") antes de publicar.

## Detalhes Técnicos
- **TanStack Start**: Uso de Server Functions para auditoria no `content_history`.
- **Zod**: Validação rigorosa dos payloads de atualização.
- **Lucide React**: Ícones consistentes com a identidade visual do projeto.
- **Tailwind CSS**: Estilização baseada em tokens semânticos (Glassmorphism e Bento Grid).
