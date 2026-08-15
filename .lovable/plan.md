# Plano de Correção: CMS Educacional - Edição de Aulas

O objetivo é diagnosticar e corrigir o fluxo de edição de aulas no CMS Educacional do S.O.S Saber, garantindo estabilidade, persistência de dados e uma interface de edição completa e responsiva para Super Admins.

## Diagnóstico

1. **Rota Inexistente**: O `EditContentButton` aponta para `/admin/modules/${moduleId}/lessons/${lessonId}/edit`, mas o arquivo de rota correspondente não existe no sistema de arquivos, causando falha na navegação.
2. **Interface de Edição Ausente**: Não há uma página dedicada para gerenciar os detalhes profundos de uma aula (Vídeos, Situações, Atividades, PDFs).
3. **Persistência Parcial**: O sistema atual foca na edição de módulos, mas as aulas ficam em um estado de rascunho simplificado.

## Implementação

### 1. Criação da Rota de Edição de Aula
- Criar o arquivo `src/routes/_authenticated/admin/modules.$moduleId.lessons.$lessonId.edit.tsx`.
- Implementar `loader` ou `useQuery` para carregar todos os dados da aula, incluindo sub-tabelas (situações, atividades, referências).

### 2. Editor de Aula Completo
- **Seção Geral**: Título, descrição, slug e status.
- **Seção de Mídia**: 
  - Editor de vídeo (URL YouTube + Metadados).
  - Gestor de PDF.
- **Seção de Conteúdo**:
  - Editor de texto Markdown.
  - Editor de Situações Práticas (Cenários interativos).
  - Editor de Atividades (Quizzes internos da aula).
- **Seção de Referências**: Vínculo com fontes científicas.

### 3. Fluxo de Salvamento e Histórico
- Implementar salvamento de rascunho e publicação via `updateLesson` no `cms.functions.ts`.
- Garantir que cada alteração gere um log no `content_history`.
- Adicionar validações de integridade para evitar perda de dados em updates parciais.

### 4. Interface e UX
- Uso de tabs ou seções claras para organizar o volume de dados.
- Feedback em tempo real de salvamento.
- Aviso de alterações pendentes ao sair da página.

## Detalhes Técnicos
- **Frontend**: TanStack Router + React Query + Tailwind CSS.
- **Backend**: Server Functions com Zod + Supabase RLS.
- **Segurança**: Validação de role `super_admin` em todas as operações de escrita.
