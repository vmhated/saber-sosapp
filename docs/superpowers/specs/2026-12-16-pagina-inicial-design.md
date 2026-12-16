# Página inicial mais direta e leve

Aprovado na conversa de 2026-12-16, com dois ajustes pedidos: textos sem promessas e
"Jornada" em carrossel com uma foto por etapa.

## Objetivo

Levar o visitante da abertura à criação da conta com menos repetição e menos peso,
sem trocar a identidade visual.

## Abordagens consideradas

- **Bloco "ritmo da RCP":** refatorar manteria a repetição, porque o carrossel já faz a mesma
  pergunta no cartão "Simulados". Escolhido: retirar.
- **Jornada:** três etapas lado a lado sem foto, ou carrossel com uma foto por etapa.
  Escolhido: carrossel.

## Regras

- **Movimento:** nada se move sozinho, só em resposta à rolagem ou ao toque. Luzes de fundo paradas e carrosséis sem troca automática.
- **Vidro:** só no menu do topo e na faixa de fatos da abertura. Cartões têm fundo sólido.
- **Jornada:** a rolagem conta a história. A seção fica fixa enquanto a pessoa rola, a linha se
  desenha, cada número acende ao ser alcançado e a foto acompanha. Tocar em uma etapa ou arrastar
  a foto leva a página até aquele ponto. No celular, só a etapa atual mostra a descrição.
  Com "reduzir movimento" ou tela muito baixa, nada fica fixo e funciona como carrossel comum.
- **Textos:** sem "metodologia premiada" nem "certificação profissional". O certificado é descrito
  como verificável, que é o que a plataforma garante.

## Fotos

Guardadas em `public/images`, 960 x 720. Origem: Pexels.

- `jornada-absorcao.webp`: https://www.pexels.com/photo/7129007/
- `jornada-visualizacao.webp`: https://www.pexels.com/photo/4144923/
- `jornada-simulacao.webp`: https://www.pexels.com/photo/33862096/
