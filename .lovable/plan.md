# Plano de Expansão do CMS Educacional S.O.S Saber

O objetivo é transformar o CMS atual em um sistema hierárquico completo (Módulo > Aula > Seções > Subtópicos), permitindo controle total sobre o conteúdo pedagógico, incluindo textos ricos, ilustrações inline e situações interativas.

## Alterações Técnicas

### 1. Banco de Dados (Supabase)
Expandir o esquema para suportar a nova hierarquia e campos detalhados:
- **Tabela `modules`**: Adicionar campos `objectives` (JSONB), `category`, `cover_url`, `intro_text`, `prerequisites` (JSONB).
- **Tabela `lessons`**: Adicionar `objective`, `cover_url`, `required_steps` (JSONB), `is_required` (boolean).
- **Nova Tabela `lesson_sections`**: Para gerenciar seções dinâmicas (Vídeo, Conteúdo, PDF, Situações) dentro de cada aula.
- **Nova Tabela `lesson_subtopics`**: Para o conteúdo textual rico (Markdown/JSON) dentro da seção de Conteúdo.
- **Nova Tabela `lesson_activities`**: (Se não existir ou precisar de expansão) para perguntas interativas.
- **RLS**: Garantir políticas de `SELECT` para `authenticated` e `ALL` para `super_admin`.

### 2. Backend (Server Functions)
Criar/Atualizar funções em `src/lib/cms.functions.ts`:
- CRUD completo para `lesson_sections`, `lesson_subtopics` e `lesson_activities`.
- Função de **Duplicação**: Lógica para clonar módulos e aulas com todas as suas dependências.
- Lógica de **Ordenação**: Funções para atualizar `order_index` em lote.
- **Histórico**: Integrar todas as novas entidades no sistema de `content_history`.

### 3. Frontend (UI/UX)
- **Editor de Módulo**: Interface expandida com todos os novos campos.
- **Editor de Aula (Full-screen)**: 
    - Implementar a "Visão em Árvore" na barra lateral para navegação rápida.
    - Editor de **Seções Dinâmicas**: Permitir adicionar, remover, reordenar e desativar seções.
    - Editor de **Conteúdo (Rich Text)**: Integrar um editor de subtópicos com suporte a Markdown avançado e inserção de ilustrações.
    - Editor de **Situações**: Melhorar o editor atual para ser mais intuitivo com drag & drop de hotspots.
- **Ações Globais**: Botões de Duplicar, Arquivar e Preview Contextual.
- **Validação**: Feedback em tempo real sobre campos obrigatórios antes da publicação.

## Etapas de Implementação

1. **Migração de Dados**: Executar SQL para expandir tabelas e criar novas.
2. **Core Logic**: Implementar server functions de CRUD e duplicação.
3. **Refatoração do Editor**: Atualizar a rota de edição de aulas para suportar a nova estrutura dinâmica.
4. **Componentes de Conteúdo**: Desenvolver os editores de Subtópicos e Atividades.
5. **Finalização**: Implementar ordenação (drag & drop), histórico detalhado e preview.
