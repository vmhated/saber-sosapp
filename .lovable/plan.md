# Plano de Implementação: Validação e Pré-visualização de YouTube no CMS

Este plano detalha a implementação da funcionalidade de validação automática e pré-visualização de vídeos do YouTube no editor de aulas do CMS, garantindo que links inválidos sejam detectados antes do salvamento.

## Alterações Técnicas

### 1. Refatoração do Editor de Aulas
- **Arquivo**: `src/routes/_authenticated/admin/modules.$moduleId/lessons.$lessonId/edit.tsx`
- **Estado Local**:
    - Adicionar `isValidatingYoutube` para gerenciar o estado de carregamento durante a validação.
    - Adicionar `youtubeMetadata` para armazenar informações do vídeo (título, thumbnail) retornadas pela API.
    - Adicionar `youtubeError` para exibir mensagens de erro específicas.
- **Lógica de Validação**:
    - Implementar um `useEffect` com *debounce* que dispara a função `getYoutubeMetadata` sempre que `formData.video_url` for alterado.
    - A validação deve ser acionada automaticamente após o usuário parar de digitar por 800ms.
- **Interface (UI)**:
    - Atualizar a aba "Mídia & PDF" para mostrar indicadores visuais de "Validando...", "URL Válida" (com ícone de check) ou "URL Inválida" (com mensagem de erro).
    - Melhorar o componente de *iframe* para lidar com estados onde a URL ainda não foi validada.

### 2. Melhoria na Função do Servidor
- **Arquivo**: `src/lib/cms.functions.ts`
- **Ação**: Garantir que a regex de extração de ID do YouTube seja robusta o suficiente para lidar com diversos formatos de link (shortlinks, links com timestamp, etc.).

### 3. Fluxo de Salvamento
- **Ação**: Impedir o salvamento de uma aula se a URL do vídeo estiver em processo de validação ou se for explicitamente inválida, a menos que o usuário confirme que deseja salvar assim mesmo (ou remover a URL).

## Detalhes para o Usuário
- O sistema agora verifica automaticamente se o link do YouTube funciona assim que você o cola.
- Uma miniatura e o título do vídeo aparecerão na aba de Mídia se o link for válido.
- Isso evita que aulas sejam publicadas com "vídeos quebrados".
