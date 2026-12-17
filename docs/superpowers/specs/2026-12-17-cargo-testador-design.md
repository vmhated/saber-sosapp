# Cargo Testador

Aprovado na conversa de 2026-12-17: é só para testar, com um cargo próprio.

## Objetivo

Quem testa a plataforma vê o perfil, o painel e os certificados em qualquer fase (nível 1,
nível 5, todos os certificados) sem precisar concluir o curso, e nada do que ele simula pode
passar por verdadeiro fora da conta dele.

## Abordagens consideradas

- **Função no Super Admin, aplicável a qualquer aluno:** descartada. Um certificado criado sem
  curso concluído apareceria como "Válido e Autêntico" na validação pública.
- **Certificados só na tela, sem registro no banco:** a página de certificados e a validação leem
  o banco, então o teste não mostraria o fluxo real.
- **Cargo Testador com ajustes próprios e certificados de demonstração** (escolhida): o teste
  passa pelas mesmas telas do aluno, e a demonstração fica marcada de ponta a ponta.

## Regras

- **Cargo:** novo valor `tester` em `platform_role`, rótulo "Testador". O Super Admin atribui na
  tela de usuários, como os demais cargos. O Testador não é staff e não acessa o admin.
- **Onde ajusta:** no próprio perfil, um painel "Modo de teste" visível só para o Testador.
- **XP e nível:** o Testador digita o XP ou escolhe o nível. Escolher o nível define o XP no
  mínimo daquele nível. O nível segue as mesmas faixas de `LEVEL_THRESHOLDS`. Com o ajuste
  ativo, perfil e painel mostram esse XP no lugar do calculado; sem ajuste, vale o real.
- **Conquistas:** o Testador marca quais ficam desbloqueadas. Com o ajuste ativo, ficam
  desbloqueadas exatamente as marcadas, e as demais aparecem bloqueadas.
- **Certificados:** o Testador marca módulos e o certificado final. Cada marcado vira uma linha em
  `certificates` com `status = 'demo'`. Um módulo em que ele já tem certificado real não ganha
  demonstração.
  - Aparecem no perfil e em "Meus certificados" como emitidos, com a faixa "Demonstração" na folha
    e na miniatura.
  - A validação pública responde "Certificado de demonstração, sem validade" (novo status `DEMO`),
    nunca "Válido e Autêntico".
- **Restaurar:** um botão apaga os ajustes e os certificados de demonstração do próprio
  Testador. O progresso real dele não muda.
- **Segurança:** os ajustes ficam numa tabela própria, que só o dono pode ler e alterar, e só se
  tiver o cargo Testador. Os certificados de demonstração são criados e apagados por uma função
  no banco que confere o cargo. O Testador nunca cria certificado `active` nem mexe em outra conta.
- **Perda do cargo:** se o Super Admin trocar o cargo, os ajustes deixam de valer na hora. Os
  certificados de demonstração continuam marcados como demonstração.

## Fora do escopo

- Alterar o progresso de aulas, simulados ou a trilha de módulos.
- O Super Admin editar dados de outros usuários.
- O Super Admin acumular o painel de teste. Para testar, ele usa uma conta Testador.

## Para quem constrói

- O ajuste entra em `useGamification`, então perfil e painel mudam juntos, por uma função pura
  testável em `gamification.ts`.
- A validação pública e a leitura de certificados precisam passar a reconhecer `demo`.
- O novo valor do enum vai numa migração separada da que o usa, porque o Postgres não aceita
  usar um valor de enum na mesma transação em que ele foi criado.
- Atualizar `types.ts` do Supabase à mão para o novo enum, a nova tabela e as novas funções.
