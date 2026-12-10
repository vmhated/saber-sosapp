export interface NotificationTemplate {
  id: string;
  name: string;
  category:
    "announcement" | "module" | "certificate" | "warning" | "security" | "maintenance" | "status";
  defaultTitle: string;
  defaultBody: string;
  variables: string[]; // e.g. ["nome", "modulo", "cargo"]
}

export const NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    id: "general_announcement",
    name: "Aviso Geral",
    category: "announcement",
    defaultTitle: "Comunicado Importante — S.O.S Saber",
    defaultBody:
      "Olá, {{nome}}! Temos um novo comunicado importante sobre as atividades da plataforma S.O.S Saber.",
    variables: ["nome"],
  },
  {
    id: "new_content",
    name: "Novo Conteúdo Disponível",
    category: "announcement",
    defaultTitle: "Novos Materiais de Estudo Disponíveis",
    defaultBody:
      "Olá, {{nome}}! Novos materiais de emergência e suporte à vida foram adicionados para aprofundar seus conhecimentos.",
    variables: ["nome"],
  },
  {
    id: "new_module",
    name: "Novo Módulo Disponível",
    category: "module",
    defaultTitle: "Novo Módulo Liberado: {{modulo}}",
    defaultBody:
      "Olá, {{nome}}! O módulo {{modulo}} acaba de ser disponibilizado para você na sua trilha de aprendizagem.",
    variables: ["nome", "modulo"],
  },
  {
    id: "certificate_issued",
    name: "Certificado Disponível",
    category: "certificate",
    defaultTitle: "Seu Certificado Está Disponível!",
    defaultBody:
      "Parabéns, {{nome}}! Seu certificado de conclusão do módulo {{modulo}} já pode ser visualizado e baixado na aba de Certificados.",
    variables: ["nome", "modulo"],
  },
  {
    id: "important_warning",
    name: "Aviso Importante",
    category: "warning",
    defaultTitle: "Atenção: Atualização Importante",
    defaultBody:
      "Olá, {{nome}}! Por favor, revise as novas diretrizes de atendimento de emergência adicionadas à plataforma.",
    variables: ["nome"],
  },
  {
    id: "scheduled_maintenance",
    name: "Manutenção Programada",
    category: "maintenance",
    defaultTitle: "Manutenção Programada do Sistema",
    defaultBody:
      "Informamos que a plataforma passará por uma manutenção preventiva em {{data}} para melhorias de desempenho.",
    variables: ["data"],
  },
  {
    id: "role_updated",
    name: "Alteração de Cargo",
    category: "security",
    defaultTitle: "Seu Cargo Foi Atualizado",
    defaultBody: "Olá, {{nome}}! Suas permissões no S.O.S Saber foram atualizadas para {{cargo}}.",
    variables: ["nome", "cargo"],
  },
  {
    id: "account_suspended",
    name: "Conta Suspensa",
    category: "security",
    defaultTitle: "Aviso de Suspensão Temporária de Conta",
    defaultBody:
      "Olá, {{nome}}! Sua conta foi temporariamente suspensa pelo seguinte motivo: {{motivo}}.",
    variables: ["nome", "motivo"],
  },
  {
    id: "account_reactivated",
    name: "Conta Reativada",
    category: "security",
    defaultTitle: "Sua Conta Foi Reativada",
    defaultBody:
      "Olá, {{nome}}! Sua conta no S.O.S Saber foi reativada com sucesso e você já pode continuar seus estudos.",
    variables: ["nome"],
  },
];

/**
 * Replaces placeholders like {{nome}}, {{modulo}}, {{cargo}}, {{motivo}}, {{data}} in a string.
 */
export function interpolateVariables(
  text: string,
  variables: Record<string, string | number | undefined | null>,
): string {
  if (!text) return "";
  let result = text;

  const defaults: Record<string, string> = {
    nome: "Aluno",
    cargo: "Aluno",
    modulo: "Módulo",
    data: new Date().toLocaleDateString("pt-BR"),
    motivo: "Atualização no sistema",
  };

  // Replace specified variables or defaults
  const keysToProcess = new Set([...Object.keys(defaults), ...Object.keys(variables)]);

  keysToProcess.forEach((key) => {
    const rawVal = variables[key];
    const val =
      rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== ""
        ? String(rawVal)
        : defaults[key] || "";
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, "gi");
    result = result.replace(regex, val);
  });

  // Clean up any remaining unhandled mustache tags like {{unhandledKey}}
  result = result.replace(/{{\s*[a-zA-Z0-9_-]+\s*}}/g, "");

  return result;
}
