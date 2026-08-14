# Plano: Fluxo de Convite e Ativação de Administradores

Implementar um sistema de convite e ativação para novos administradores, permitindo que super-administradores cadastrem e-mail, nome e papel, enviando um convite por e-mail e atribuindo o papel correto automaticamente após a ativação.

## 1. Backend (Supabase/PostgreSQL)

- **Nova Tabela `admin_invites`**:
  - `id`: UUID PK
  - `email`: TEXT (Unique)
  - `full_name`: TEXT
  - `role`: app_role (admin, editor, moderator, etc.)
  - `invited_by`: UUID (FK auth.users)
  - `token`: TEXT (Unique, para ativação)
  - `status`: ENUM ('pending', 'accepted', 'expired')
  - `created_at`, `expires_at`: TIMESTAMP
- **Segurança (RLS)**:
  - Apenas `super_admin` pode visualizar, inserir e deletar convites.
  - Revogar `EXECUTE` em funções sensíveis de convite para papéis não-admin.
- **Trigger de Ativação**:
  - Quando um usuário se cadastra com um e-mail que possui um convite pendente, atribuir automaticamente o `role` na tabela `platform_user_roles`.

## 2. Lógica de Negócio (Server Functions)

- **`inviteAdmin`**: 
  - Valida se o chamador é `super_admin`.
  - Gera um token seguro.
  - Insere na tabela `admin_invites`.
  - Dispara o e-mail de convite com link de ativação (`/auth?mode=signup&invite=token`).
- **`acceptInvite`**:
  - Verifica a validade do token.
  - Marca o convite como 'accepted'.
  - Associa o novo usuário ao papel convidado.

## 3. Frontend (React/TanStack)

- **Dashboard Admin (`/_authenticated/admin/convites`)**:
  - Interface para gerenciar convites (Lista + Formulário "Novo Admin").
  - Botão para "Reenviar Convite" e "Cancelar".
- **Fluxo de Auth (`/auth`)**:
  - Detectar parâmetro `invite` na URL.
  - Preencher automaticamente e-mail e nome (se disponível) no formulário de signup.
  - Exibir mensagem de boas-vindas personalizada ("Você foi convidado como Editor").
- **Proteção de Rotas**:
  - Garantir que apenas usuários com papéis administrativos acessem as seções de gestão.

## Detalhes Técnicos

- **Segurança**: Uso de `SECURITY DEFINER` para funções que manipulam papéis de usuário, com checagem rigorosa de `has_role(auth.uid(), 'super_admin')`.
- **E-mail**: Uso do sistema de e-mails do Supabase para o envio dos convites.
- **UX**: Feedback imediato via `sonner` e estados de loading em todos os botões de ação.
