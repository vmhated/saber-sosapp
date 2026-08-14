# Plano de Implementação — Funcionalidade de Consulta S.O.S Saber

Este plano detalha a reestruturação da funcionalidade "Consulta" para atuar como uma biblioteca inteligente e pesquisável de primeiros socorros, integrada aos conteúdos educacionais oficiais.

## 1. Arquitetura de Dados e Indexação

Como não existem colunas explícitas de `tags` ou `keywords` nas tabelas principais, a busca será realizada de forma textual nos campos existentes:
- **Módulos:** `title`, `summary`, `description`, `category`.
- **Aulas:** `title`, `description`, `objective`.
- **Situações:** `title`, `scenario`, `explanation`.
- **Referências Rápidas (Quick Reference):** `title`, `summary`, `category`.

### Mudanças no Banco de Dados (Opcional/Futuro)
Adicionar suporte a `tags` (JSONB ou array) nas tabelas `modules` e `lessons` para melhorar a precisão da busca, conforme solicitado nos requisitos de administração.

## 2. Implementação da Busca (Frontend)

Criaremos um hook `useSearch` que consolida dados de múltiplas fontes e aplica filtros de relevância.

### Estrutura de Resultados
Cada resultado terá um `type`:
- `MODULE`: Link para `/modulos/$slug`
- `LESSON`: Link para `/modulos/$slug/aula/$lessonSlug`
- `SITUATION`: Link para a aula que contém a situação
- `QUICK_REF`: Link para o card de referência rápida
- `PDF`: Link direto para o material PDF da aula

## 3. Interface do Usuário (UI)

A página principal de Consulta (`src/routes/consulta.index.tsx`) será redesenhada para focar na barra de busca.

### Componentes:
- **Hero de Busca:** Barra de pesquisa proeminente com sugestões.
- **Categorias Dinâmicas:** Baseadas nas categorias reais do banco (Cardiovascular, Respiratório, Trauma, Clínico).
- **Seção "E se acontecesse com você?":** Cards baseados na tabela `lesson_situations`.
- **Lista de Resultados:** Filtrável por tipo (Aula, PDF, Vídeo, etc.).
- **Aviso Educacional:** Rodapé discreto sobre finalidade educativa.

## 4. Integração de Rotas

- Unificar `src/routes/busca.tsx` e `src/routes/consulta.index.tsx`.
- A rota `/consulta` passará a ser a central de busca e guias rápidos.
- Manter o acesso rápido a números de emergência (SAMU, etc) como uma seção fixa ou modal acessível.

## Detalhes Técnicos

- **Tecnologia:** TanStack Query para cache de busca, Lucide React para iconografia.
- **Filtros:** Implementados via estado local ou parâmetros de busca (search params).
- **Responsividade:** Layout em lista para mobile, cards em grid para desktop.
- **Segurança:** Todas as consultas via Supabase respeitando RLS existente.

---

**Observação:** Não será utilizada IA para geração de diagnósticos ou tratamentos, apenas como mecanismo de recuperação de conteúdo oficial conforme solicitado.
