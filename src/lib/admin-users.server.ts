import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Ensures the caller has the 'super_admin' role.
 */
export async function ensureSuperAdminRole(supabase: SupabaseClient<any>, userId: string) {
  const { data: roles, error } = await supabase
    .from("platform_user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) {
    throw new Error("Acesso negado: não foi possível verificar suas permissões.");
  }

  const hasSuperAdmin = roles?.some((r: { role: string }) => r.role === "super_admin");
  if (!hasSuperAdmin) {
    throw new Error(
      "Acesso negado: você precisa de privilégios de Super Admin para gerenciar usuários.",
    );
  }

  return userId;
}

/**
 * Checks if a target user account is protected against administrative mutation.
 */
export async function isTargetAccountProtected(
  supabaseAdmin: SupabaseClient<any>,
  targetUserId: string,
): Promise<boolean> {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("is_protected")
    .eq("id", targetUserId)
    .maybeSingle();

  if (error || !profile) return false;
  return Boolean(profile.is_protected);
}

/**
 * Records an entry into admin_audit_logs.
 */
export async function recordAuditLog(
  supabaseAdmin: SupabaseClient<any>,
  params: {
    actorId: string;
    targetUserId?: string | null;
    action: string;
    previousValue?: any;
    newValue?: any;
    reason?: string | null;
    ipAddress?: string | null;
    metadata?: Record<string, any>;
  },
) {
  try {
    await supabaseAdmin.from("admin_audit_logs").insert({
      actor_id: params.actorId,
      target_user_id: params.targetUserId || null,
      action: params.action,
      previous_value: params.previousValue || null,
      new_value: params.newValue || null,
      reason: params.reason || null,
      ip_address: params.ipAddress || null,
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.error("Failed to write admin audit log:", err);
  }
}
