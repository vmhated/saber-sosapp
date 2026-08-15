import type { SupabaseClient } from "@supabase/supabase-js";

/** Verifies the caller is a super_admin using their own RLS-scoped client. */
export async function ensureSuperAdmin(supabase: SupabaseClient<any>, userId: string) {
  const { data: roles, error } = await supabase
    .from("platform_user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) throw new Error("Não foi possível verificar suas permissões.");
  if (!roles?.some((r: { role: string }) => r.role === "super_admin")) {
    throw new Error("Você não possui permissão para editar este conteúdo.");
  }
  return userId;
}
