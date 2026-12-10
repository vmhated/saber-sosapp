import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Verifies the caller has CMS editing permissions (super_admin, editor, or moderator).
 * Maintained as ensureSuperAdmin name for backward compatibility across server function invocations.
 */
export async function ensureSuperAdmin(supabase: SupabaseClient<any>, userId: string) {
  const { data: roles, error } = await supabase
    .from("platform_user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) throw new Error("Não foi possível verificar suas permissões.");
  const userRoles = (roles ?? []).map((r: { role: string }) => r.role);
  const hasCmsAccess = userRoles.some(
    (r) => r === "super_admin" || r === "editor" || r === "moderator",
  );

  if (!hasCmsAccess) {
    throw new Error("Você não possui permissão para editar este conteúdo.");
  }
  return userId;
}
