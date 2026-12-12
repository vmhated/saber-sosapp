# Refino visual do S.O.S Saber

Aprovado na conversa de 2026-12-12 (opção B), com ênfase em espaçamento e na
responsividade de botões e textos no celular.

## Objetivo

Deixar o site mais limpo e legível sem trocar a identidade: vermelho, Plus Jakarta Sans,
cantos arredondados e temas claro/escuro permanecem.

## Abordagens consideradas

- **A. Só a base** (botões, textos, cartões, animações): barata, mas não resolve o celular.
- **B. Base + telas principais** (escolhida): resolve também navegação, vazios e lacunas.
- **C. B + página inicial refeita**: maior impacto, mas se afasta do visual atual.

## Regras

- **Cor:** preenchimento vermelho `#D32F2F` (texto branco a 4,98:1). No escuro, texto vermelho mais claro.
- **Botões:** pílula, 44 px de altura no celular, um vermelho por área, rótulo em frase normal.
  O estado de hover não aumenta o botão; o toque afunda de leve.
- **Textos:** mínimo de 12 px. Campos com 16 px no celular (evita o zoom automático do iOS).
  Maiúsculas só em selos curtos.
- **Espaçamento:** três medidas fluidas, usadas em todas as telas do aluno:
  `section-y` (entre seções), `stack-page` (entre blocos) e `card-pad` (dentro do cartão).
  Nenhuma altura mínima que crie vazio sem conteúdo.
- **Movimento:** só em resposta ao aluno (progresso, resposta, conclusão). Respeita "reduzir movimento".

## Telas

- **Estrutura:** logo legível, cabeçalho mais baixo, S.O.S na barra inferior.
- **Central S.O.S (`/consulta`):** usa o menu do site; 192, 193 e 190 visíveis sem rolar no celular.
- **Módulos, aula, simulado, progresso, certificados:** esboço de carregamento, cartões compactos.
- **Dashboard:** um único "continuar" e a mesma trilha do perfil.
- **Início:** foto guardada no projeto; números sem fonte trocados por fatos verificáveis.

## Fora do escopo

Painel administrativo (recebe só a base compartilhada), textos médicos, banco de dados e regras de progresso.

## Verificação

Testes, tipos e build; capturas em 320, 375, 768 e 1440 px, claro e escuro; sem rolagem
horizontal, sem texto abaixo de 12 px e sem botão abaixo de 44 px no celular.
