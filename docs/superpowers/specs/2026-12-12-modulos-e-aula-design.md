# Módulos e aula: trilha, miniaturas e contagem automática

Aprovado na conversa de 2026-12-12. Segue as regras de `2026-12-12-refino-visual-design.md`.

## Objetivo

O aluno vê de imediato onde parou, reconhece cada aula pela imagem e não precisa ligar um cronômetro à mão.

## Abordagens consideradas

- **A. Só polir os cartões:** não mostra onde o aluno parou.
- **B. Trilha com miniaturas e aula com lista ao lado** (escolhida).
- **C. Efeito de vidro da página inicial:** disputa atenção com o vídeo.

## Design

- **Módulos:** linha vertical. O módulo atual fica aberto, com suas aulas; os outros ficam compactos.
  Sai o bloco de emergência, que já está no menu e na barra inferior.
- **Módulo:** botão para continuar no topo e a mesma lista de aulas.
- **Aula:** vídeo, título, etapas numeradas e painel de progresso. Lista de aulas ao lado a partir de 1280 px, abaixo no resto.
- **Miniaturas:** capa da aula, senão a do YouTube, senão um ícone. Sempre pequenas.
- **Contagem:** o tempo conta enquanto o vídeo toca. Pular trechos não conta.
- **Sem mudança:** cores, fonte, temas, regras de desbloqueio e banco de dados. O servidor continua validando o tempo.

## Regras da contagem

- Tempo exigido: `videoRequiredSeconds` (80% da duração cadastrada, ou 30 s sem cadastro), limitado a 80% da duração real.
- Se o servidor ainda pedir tempo, a tela mostra quanto falta e confirma sozinha.
- Sem vídeo, com vídeo bloqueado ou sem a API do YouTube, aparece um botão para confirmar à mão; o servidor decide.

## Plano

1. `src/lib/video-watch.ts`: soma do tempo assistido e tempo exigido (com testes).
2. `src/lib/lesson-status.ts`: situação de cada aula, mesma regra de antes (com testes).
3. `src/lib/youtube-iframe.ts` e `src/hooks/use-watched-video.ts`: player do YouTube.
4. `src/components/lesson/`: `LessonList`, `LessonSteps`, `VideoStep` (com testes do fluxo).
5. Páginas: `modulos.index`, `modulos.$slug.index`, `modulos.$slug.aula.$lessonSlug` e `PageSkeleton`.
6. Testes, tipos, build e capturas em 320, 375, 768, 1280 e 1440 px, claro e escuro.
