# Comemorações, emblemas e novas conquistas

Aprovado na conversa de 2026-12-17, com comemorações sóbrias.

## Objetivo

Cada avanço do aluno tem uma resposta visível, proporcional à importância dele, e o motiva a
continuar sem tirar a seriedade de um curso de primeiros socorros.

## Abordagens consideradas

- **Comemorações festivas (confete, explosão de cores):** descartadas pelo dono; não combinam
  com o tema.
- **Registrar no banco as conquistas já vistas (`user_achievements`):** valeria entre aparelhos,
  mas exigiria preencher o passado de todos os alunos e travaria para sempre conquistas que o
  Testador desbloqueia no modo de teste.
- **Guardar no navegador o que a pessoa já viu, por conta** (escolhida): sem migração. Na primeira
  visita de cada aparelho tudo é marcado como visto em silêncio, então ninguém recebe uma
  enxurrada de comemorações antigas.

## Regras

- **Tom:** sóbrio. Selo carimbado, linha de batimento cardíaco, brilho discreto, nas cores do app.
  Sem confete e sem som.
- **Movimento reduzido:** com `prefers-reduced-motion`, tudo vira um aparecimento simples
  (`useCalmMotion`).
- **Aula concluída (pequena):** na página da aula, o check se desenha e um "+50 XP" sobe e some.
  Dura cerca de 1,2 s e depois volta ao módulo, como hoje. Substitui o aviso "Aula concluída.".
- **Simulado aprovado com aulas pendentes (média):** o painel de aprovação atual ganha a entrada
  do selo e a nota contando até o valor.
- **Módulo concluído (grande):** simulado oficial aprovado e certificado emitido. A linha de
  eletrocardiograma se desenha e vira um batimento, o selo do certificado é carimbado, o XP do
  módulo (+100 do simulado, +200 do módulo) conta até o total e aparece "Ver certificado".
- **Conquista desbloqueada (média):** um cartão entra no canto com o emblema sendo carimbado e um
  brilho passando. Aparece uma vez por conquista e por conta, em qualquer página logada. Várias
  de uma vez entram em fila.
- **Subir de nível (média):** cartão com o número do nível virando e o título novo. Entra na mesma
  fila das conquistas.
- **Primeira visita do aparelho:** marca as conquistas e o nível atuais como vistos, sem
  comemorar.
- **Testador:** o modo de teste também dispara as comemorações; isso ajuda a testá-las.
- **Emblemas:** desenho próprio, em SVG, no estilo do certificado (cruz, batimento, selo), um por
  conquista, no lugar dos ícones genéricos. Versão apagada e tracejada para as bloqueadas.
- **Novas conquistas** (de 5 para 11), todas calculadas com dados que já existem:
  - Primeira aula: 1 aula concluída.
  - Aprovado de primeira: simulado aprovado na tentativa 1.
  - Nota máxima: 100% em um simulado.
  - Meio caminho: metade dos módulos concluídos (arredondando para cima).
  - Uma semana de estudo: 7 dias seguidos.
  - Cinco horas de estudo: 5 h de estudo registradas.

## Fora do escopo

- Ícones do restante do app.
- Gravar conquistas no banco ou mudar o cálculo de XP.

## Para quem constrói

- `framer-motion` já está instalado; `useCalmMotion` decide a versão sem movimento.
- A fila de comemorações fica no `AppShell`, que envolve as páginas logadas e as de módulo, aula
  e simulado.
