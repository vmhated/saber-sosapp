# Auditoria Funcional e Correções CMS Educacional

Auditoria e correção completa das funcionalidades do CMS Educacional S.O.S Saber, garantindo que todos os fluxos de edição, persistência e visualização estejam 100% operacionais.

## Funcionalidades para Auditoria e Correção

### 1. Gestão de Módulos
- **Adicionar/Editar/Arquivar**: Verificar se os handlers em `src/routes/_authenticated/admin/modules.index.tsx` e `src/routes/_authenticated/admin/modules.$moduleId.edit.tsx` estão conectados às server functions.
- **Persistência**: Confirmar se `updateModule` registra corretamente no `content_history`.

### 2. Editor de Aula Full-Screen
- **Componentização**: Mover seções do editor para componentes menores para facilitar manutenção.
- **Persistência de Campos**: Garantir que todos os campos (título, descrição, status) em `src/routes/_authenticated/admin/modules.$moduleId/lessons.$lessonId/edit.tsx` salvam corretamente via `updateLesson`.
- **Prevenção de Perda**: Verificar o listener de `beforeunload` e o feedback de "Alterações não salvas".

### 3. Vídeos e YouTube
- **Embed e Preview**: Corrigir a validação para suportar URLs de vídeo, Shorts e Live, garantindo a conversão para o formato `/embed/`.
- **Progresso**: Validar a integração entre o `iframe` do YouTube e a server function `upsertProgress` no lado do aluno.

### 4. Conteúdo Rico (Markdown)
- **Ferramentas de Edição**: Adicionar botões de atalho (Negrito, Itálico, Listas) no editor de texto da aula.
- **Visualização**: Garantir que o componente `Markdown` renderiza corretamente as citações e destaques.

### 5. Situações Práticas e Ilustrações
- **CRUD Completo**: Implementar a adição e edição real de situações práticas e ilustrações (hoje estão parcialmente mockadas ou limitadas no editor).
- **Interatividade**: Garantir que o aluno veja as alterações feitas no editor em tempo real via modo Preview.

### 6. Histórico e Restauração
- **Logs**: Verificar se todas as edições geram snapshots em `content_history`.
- **Restauração**: Implementar a funcionalidade de "Restaurar Versão" na página de histórico.

## Detalhes Técnicos
- **Server Functions**: Utilizar `requireSupabaseAuth` e `ensureSuperAdmin` em todas as ações de escrita.
- **Feedback UI**: Padronizar estados de `isSaving`, `toast.success` e `toast.error`.
- **Segurança RLS**: Revisar permissões de `content_history` e `lesson_situations`.
