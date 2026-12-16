# Validar certificado

Aprovado na conversa de 2026-12-16, mantendo a foto do aluno.

## Objetivo

Quem recebe um certificado descobre em segundos se ele é verdadeiro, e a página nunca acusa
de falso um certificado que ela não conseguiu consultar.

## Abordagens consideradas

- **Só trocar as cores:** manteria o erro que confunde falha de conexão com certificado inexistente.
- **Página única com campo fixo** (escolhida): conferir outro código não exige voltar.
- **Separar busca e resultado em dois endereços:** quebraria os links e QR Codes já emitidos.

## Regras

- **Quatro respostas:** válido, revogado, não encontrado e "não foi possível consultar agora".
  Falha de consulta nunca vira "não encontrado".
- **Campo:** aceita código ou link, em qualquer caixa, com espaços ou traços longos.
- **Dados:** vêm da mesma conversão usada na folha do certificado, para nunca divergirem.
- **Foto:** a atual do perfil, lida no servidor; a da emissão é a reserva. Aparece a quem tem o
  código, para ajudar a confirmar a pessoa.
- **Voltar:** retorna à página de origem. Em aba nova ou vindo do QR Code, leva o aluno logado aos
  certificados dele e os demais ao site.
- **Visual:** o papel de eletrocardiograma do próprio certificado. O traçado responde junto com o
  texto: batimento regular no válido, linha que para no revogado, sem sinal nos demais. O
  certificado real fica ao lado do resultado.
- **Textos:** sem "registro imutável" nem "conforme diretrizes internacionais".
- **Endereços:** `/certificados/validar/:code` e `/certificados/validar/CONSULTA` continuam iguais.

## Fora do escopo

Banco de dados, emissão, revogação e a janela do certificado completo.
