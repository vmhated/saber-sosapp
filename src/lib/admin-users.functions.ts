import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ensureSuperAdminRole, isTargetAccountProtected, recordAuditLog } from "./admin-users.server";
import { PlatformRole } from "./platform";
import { interpolateVariables } from "./notification-templates";

export interface UserInboxNotification {
  id: string;
  user_id: string;
  notification_id: string | null;
  title: string;
  body: string;
  category: string;
  read: boolean;
  read_at: string | null;
  created_at: string;
}

/**
 * Helper to get admin DB client (supabaseAdmin with service role if available, or caller's supabase client)
 */
async function getDbClient(contextSupabase: any) {
  if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      if (supabaseAdmin) return supabaseAdmin;
    } catch {
      // Fallback to caller's client
    }
  }
  return contextSupabase;
}

// ==========================================
// 1. GET METRICS & ANALYTICS
// ==========================================

export const getAdminUserMetricsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        period: z.enum(["7d", "30d", "90d", "1y", "all"]).default("30d"),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Auto-sync missing profiles/roles from auth.users if service role is available
    if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: authResult } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (authResult?.users && authResult.users.length > 0) {
          const authUsers = authResult.users;
          const { data: existingProfiles } = await db.from("profiles").select("id, email");
          const existingProfileIds = new Set((existingProfiles || []).map((p: any) => p.id));
          const missingProfiles = authUsers.filter((u) => !existingProfileIds.has(u.id));

          if (missingProfiles.length > 0) {
            const newProfileRows = missingProfiles.map((u) => ({
              id: u.id,
              email: u.email || null,
              full_name: u.user_metadata?.full_name || u.user_metadata?.name || (u.email ? u.email.split("@")[0] : "Aluno"),
              avatar_url: u.user_metadata?.avatar_url || null,
              reference_city: u.user_metadata?.reference_city || "Graça",
              status: "active" as const,
              is_protected: false,
              created_at: u.created_at || new Date().toISOString(),
            }));
            await db.from("profiles").upsert(newProfileRows, { onConflict: "id" });
          }

          // Ensure email field is populated
          const profilesNeedingEmail = (existingProfiles || []).filter((p: any) => !p.email);
          if (profilesNeedingEmail.length > 0) {
            const emailMap = new Map(authUsers.map((u) => [u.id, u.email]));
            for (const p of profilesNeedingEmail) {
              const userEmail = emailMap.get(p.id);
              if (userEmail) {
                await db.from("profiles").update({ email: userEmail }).eq("id", p.id);
              }
            }
          }

          // Ensure roles exist for all users
          const { data: existingRoles } = await db.from("platform_user_roles").select("user_id");
          const existingRoleUserIds = new Set((existingRoles || []).map((r: any) => r.user_id));
          const missingRoleUsers = authUsers.filter((u) => !existingRoleUserIds.has(u.id));

          if (missingRoleUsers.length > 0) {
            const newRoleRows = missingRoleUsers.map((u) => ({
              user_id: u.id,
              role: "student" as const,
            }));
            await db.from("platform_user_roles").insert(newRoleRows);
          }
        }
      } catch (err) {
        console.error("[getAdminUserMetricsFn Sync Warning]:", err);
      }
    }

    // 2. Fetch all profiles
    const { data: profiles, error: profilesError } = await db
      .from("profiles")
      .select("id, status, reference_city, created_at, xp, level");

    if (profilesError) {
      console.error("[getAdminUserMetricsFn Profiles Error]:", profilesError);
      throw new Error("Não foi possível carregar as métricas de usuários.");
    }

    const profileList: any[] = profiles || [];
    const totalUsers = profileList.length;

    const activeUsers = profileList.filter((p: any) => (p.status || "active") === "active").length;
    const inactiveUsers = profileList.filter((p: any) => p.status === "inactive").length;
    const suspendedUsers = profileList.filter((p: any) => p.status === "suspended").length;
    const bannedUsers = profileList.filter((p: any) => p.status === "banned").length;

    // 3. Fetch roles distribution
    const { data: rolesData } = await db
      .from("platform_user_roles")
      .select("user_id, role");

    const roleList: any[] = rolesData || [];

    let studentsCount = 0;
    let moderatorsCount = 0;
    let adminsCount = 0;
    let superAdminsCount = 0;

    roleList.forEach((r: any) => {
      if (r.role === "super_admin") superAdminsCount++;
      else if (r.role === "editor") adminsCount++;
      else if (r.role === "moderator") moderatorsCount++;
      else if (r.role === "student") studentsCount++;
    });

    // If any user profile lacks an explicit role entry, consider them a student
    const assignedRoleUserIds = new Set(roleList.map((r: any) => r.user_id));
    const unassignedCount = profileList.filter((p: any) => !assignedRoleUserIds.has(p.id)).length;
    studentsCount += unassignedCount;

    // 4. New users in period
    const now = new Date();
    let cutoffDays = 30;
    if (input.period === "7d") cutoffDays = 7;
    else if (input.period === "90d") cutoffDays = 90;
    else if (input.period === "1y") cutoffDays = 365;
    else if (input.period === "all") cutoffDays = 3650;

    const cutoffDate = new Date(now.getTime() - cutoffDays * 24 * 60 * 60 * 1000);
    const newUsers = profileList.filter((p: any) => p.created_at && new Date(p.created_at) >= cutoffDate).length;

    // 5. City distribution
    const cityCounts: Record<string, number> = {
      Graça: 0,
      Mucambo: 0,
      Pacujá: 0,
      Outra: 0,
    };
    profileList.forEach((p: any) => {
      const city = p.reference_city;
      if (city === "Graça" || city === "Mucambo" || city === "Pacujá") {
        cityCounts[city]++;
      } else {
        cityCounts.Outra++;
      }
    });

    // 6. Aggregate quiz attempts
    const { data: attempts } = await db
      .from("quiz_attempts")
      .select("score, passed");

    const attemptList: any[] = attempts || [];
    const totalAttempts = attemptList.length;
    const avgScore =
      totalAttempts > 0
        ? Math.round(
            attemptList.reduce((acc: number, curr: any) => acc + (Number(curr.score) || 0), 0) /
              totalAttempts
          )
        : 0;

    // 7. Aggregate certificates
    const { count: certsCount } = await db
      .from("certificates")
      .select("*", { count: "exact", head: true });

    // 8. Aggregate lesson progress
    const { data: progressList } = await db
      .from("lesson_progress")
      .select("seconds_spent");

    const progList: any[] = progressList || [];
    const totalSeconds = progList.reduce((acc: number, p: any) => acc + (p.seconds_spent || 0), 0);
    const avgStudyMinutes =
      totalUsers > 0 ? Math.round(totalSeconds / 60 / totalUsers) : 0;

    return {
      totalUsers,
      activeUsers,
      inactiveUsers,
      newUsers,
      suspendedUsers,
      bannedUsers,
      studentsCount,
      moderatorsCount,
      adminsCount,
      superAdminsCount: Math.max(superAdminsCount, 1),
      cityCounts,
      avgScore,
      totalCertificates: certsCount || 0,
      avgStudyMinutes,
    };
  });

// ==========================================
// 2. GET PAGINATED USERS LIST
// ==========================================

export const getAdminUsersListFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        search: z.string().optional().default(""),
        role: z.string().optional().default("all"),
        status: z.string().optional().default("all"),
        city: z.string().optional().default("all"),
        period: z.string().optional().default("all"),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(5).max(100).default(20),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Auto-sync missing profiles/roles from auth.users if service role is available
    if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: authResult } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (authResult?.users && authResult.users.length > 0) {
          const authUsers = authResult.users;
          const { data: existingProfiles } = await db.from("profiles").select("id, email");
          const existingProfileIds = new Set((existingProfiles || []).map((p: any) => p.id));
          const missingProfiles = authUsers.filter((u) => !existingProfileIds.has(u.id));

          if (missingProfiles.length > 0) {
            const newProfileRows = missingProfiles.map((u) => ({
              id: u.id,
              email: u.email || null,
              full_name: u.user_metadata?.full_name || u.user_metadata?.name || (u.email ? u.email.split("@")[0] : "Aluno"),
              avatar_url: u.user_metadata?.avatar_url || null,
              reference_city: u.user_metadata?.reference_city || "Graça",
              status: "active" as const,
              is_protected: false,
              created_at: u.created_at || new Date().toISOString(),
            }));
            await db.from("profiles").upsert(newProfileRows, { onConflict: "id" });
          }

          // Backfill email on profiles that have null email
          const profilesToUpdateEmail = (existingProfiles || []).filter((p: any) => !p.email);
          if (profilesToUpdateEmail.length > 0) {
            const emailMap = new Map(authUsers.map((u) => [u.id, u.email]));
            for (const p of profilesToUpdateEmail) {
              const userEmail = emailMap.get(p.id);
              if (userEmail) {
                await db.from("profiles").update({ email: userEmail }).eq("id", p.id);
              }
            }
          }

          // Ensure roles exist for all users
          const { data: existingRoles } = await db.from("platform_user_roles").select("user_id");
          const existingRoleUserIds = new Set((existingRoles || []).map((r: any) => r.user_id));
          const missingRoleUsers = authUsers.filter((u) => !existingRoleUserIds.has(u.id));

          if (missingRoleUsers.length > 0) {
            const newRoleRows = missingRoleUsers.map((u) => ({
              user_id: u.id,
              role: "student" as const,
            }));
            await db.from("platform_user_roles").insert(newRoleRows);
          }
        }
      } catch (err) {
        console.error("[getAdminUsersListFn Sync Warning]:", err);
      }
    }

    // 2. Build Base Query for Profiles
    let query = db
      .from("profiles")
      .select(
        "id, email, full_name, avatar_url, reference_city, status, is_protected, created_at, xp, level, last_activity_date",
        { count: "exact" }
      );

    // 3. Role Filter (applied AT THE DATABASE LEVEL before pagination)
    if (input.role !== "all") {
      const { data: userRolesData } = await db
        .from("platform_user_roles")
        .select("user_id")
        .eq("role", input.role as any);

      const targetUserIds = (userRolesData || []).map((r: any) => r.user_id);
      if (targetUserIds.length === 0) {
        return {
          users: [],
          totalCount: 0,
          page: input.page,
          pageSize: input.pageSize,
          totalPages: 1,
        };
      }
      query = query.in("id", targetUserIds);
    }

    // 4. Search Filter (searches across name, email, city, or ID)
    if (input.search.trim()) {
      const s = input.search.trim();
      const isUuid = s.match(/^[0-9a-fA-F-]{36}$/);
      if (isUuid) {
        query = query.eq("id", s);
      } else {
        query = query.or(`full_name.ilike.%${s}%,email.ilike.%${s}%,reference_city.ilike.%${s}%`);
      }
    }

    // 5. City Filter
    if (input.city !== "all") {
      query = query.eq("reference_city", input.city);
    }

    // 6. Status Filter
    if (input.status !== "all") {
      query = query.eq("status", input.status as any);
    }

    // 7. Creation Period Filter
    if (input.period !== "all") {
      const now = new Date();
      let days = 30;
      if (input.period === "today") days = 1;
      else if (input.period === "7d") days = 7;
      else if (input.period === "30d") days = 30;
      else if (input.period === "90d") days = 90;
      else if (input.period === "1y") days = 365;

      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
      query = query.gte("created_at", cutoff);
    }

    // 8. Pagination & Ordering (Newest registered users first)
    const from = (input.page - 1) * input.pageSize;
    const to = from + input.pageSize - 1;

    query = query.order("created_at", { ascending: false }).range(from, to);

    const { data: rawProfiles, count, error } = await query;
    if (error) {
      console.error("[getAdminUsersListFn Error]:", error);
      throw new Error("Não foi possível carregar a lista de usuários: " + error.message);
    }

    const profiles: any[] = rawProfiles || [];

    // 9. Fetch roles for the profiles on the current page
    const userIds = profiles.map((p: any) => p.id);
    let rolesMap: Record<string, PlatformRole[]> = {};
    if (userIds.length > 0) {
      const { data: rolesData } = await db
        .from("platform_user_roles")
        .select("user_id, role")
        .in("user_id", userIds);

      (rolesData || []).forEach((r: any) => {
        if (!rolesMap[r.user_id]) rolesMap[r.user_id] = [];
        rolesMap[r.user_id].push(r.role as PlatformRole);
      });
    }

    // 10. Map & Enrich User Records
    const enrichedUsers = profiles.map((p: any) => {
      const userRoles = rolesMap[p.id] || ["student"];
      const primaryRole: PlatformRole = userRoles.includes("super_admin")
        ? "super_admin"
        : userRoles.includes("editor")
        ? "editor"
        : userRoles.includes("moderator")
        ? "moderator"
        : "student";

      const name = p.full_name || (p.email ? p.email.split("@")[0] : "Aluno");
      const email = p.email || `aluno-${p.id.slice(0, 8)}@sos-saber.app`;

      return {
        id: p.id,
        name,
        email,
        photo: p.avatar_url || null,
        city: p.reference_city || "Não informado",
        role: primaryRole,
        status: (p.status || "active") as "active" | "inactive" | "suspended" | "banned",
        isProtected: Boolean(p.is_protected),
        createdAt: p.created_at || new Date().toISOString(),
        lastSeenAt: p.last_activity_date || null,
        xp: p.xp || 0,
        level: p.level || 1,
      };
    });

    const totalCount = count !== null && count !== undefined ? count : enrichedUsers.length;

    return {
      users: enrichedUsers,
      totalCount,
      page: input.page,
      pageSize: input.pageSize,
      totalPages: Math.max(1, Math.ceil(totalCount / input.pageSize)),
    };
  });

// ==========================================
// 3. GET SINGLE USER DETAILS
// ==========================================

export const getAdminUserDetailsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ userId: z.string().uuid() }).parse(data))
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Profile
    let { data: rawProfile } = await db
      .from("profiles")
      .select("*")
      .eq("id", input.userId)
      .maybeSingle();

    let profile: any = rawProfile;

    if (!profile) {
      profile = {
        id: input.userId,
        full_name: "Aluno",
        avatar_url: null,
        reference_city: "Graça",
        status: "active",
        suspended_until: null,
        ban_reason: null,
        is_protected: false,
        created_at: new Date().toISOString(),
        last_activity_date: new Date().toISOString(),
        xp: 0,
        level: 1,
      };
    }

    // 2. Auth user email
    let email = "";
    let lastSignInAt = "";
    if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(input.userId);
        email = authUser?.user?.email || "";
        lastSignInAt = authUser?.user?.last_sign_in_at || "";
      } catch {
        // Ignore
      }
    }

    // 3. Roles
    const { data: rolesData } = await db
      .from("platform_user_roles")
      .select("role")
      .eq("user_id", input.userId);

    const roleList: any[] = rolesData || [];
    const roles: PlatformRole[] = roleList.map((r: any) => r.role as PlatformRole);
    if (roles.length === 0) roles.push("student");

    const primaryRole: PlatformRole = roles.includes("super_admin")
      ? "super_admin"
      : roles.includes("editor")
      ? "editor"
      : roles.includes("moderator")
      ? "moderator"
      : "student";

    // 4. Progress on lessons
    const { data: progressList } = await db
      .from("lesson_progress")
      .select("*, lesson:lessons(id, title, kind, module_id)")
      .eq("user_id", input.userId);

    const progList: any[] = progressList || [];

    // 5. Quiz Attempts
    const { data: attempts } = await db
      .from("quiz_attempts")
      .select("*, module:modules(title, slug)")
      .eq("user_id", input.userId)
      .order("created_at", { ascending: false });

    const attemptList: any[] = attempts || [];

    // 6. Certificates
    const { data: certificates } = await db
      .from("certificates")
      .select("*, module:modules(title)")
      .eq("user_id", input.userId)
      .order("issued_at", { ascending: false });

    const certList: any[] = certificates || [];

    // 7. Audit logs for this user
    const { data: auditLogs } = await db
      .from("admin_audit_logs")
      .select("id, action, reason, created_at, actor_id")
      .eq("target_user_id", input.userId)
      .order("created_at", { ascending: false })
      .limit(10);

    const auditList: any[] = auditLogs || [];

    // 8. Modules completion breakdown
    const { data: allModules } = await db
      .from("modules")
      .select("id, title, slug, order_index")
      .eq("status", "published")
      .order("order_index");

    const modList: any[] = allModules || [];

    const modulesProgress = modList.map((m: any) => {
      const moduleAttempts = attemptList.filter((a: any) => a.module_id === m.id);
      const bestAttempt = moduleAttempts.sort((a: any, b: any) => Number(b.score) - Number(a.score))[0];
      const moduleLessonsProgress = progList.filter((p: any) => p.module_id === m.id);
      const totalSeconds = moduleLessonsProgress.reduce((acc: number, curr: any) => acc + (curr.seconds_spent || 0), 0);
      const passed = bestAttempt ? bestAttempt.passed : false;

      return {
        id: m.id,
        title: m.title,
        slug: m.slug,
        orderIndex: m.order_index,
        passed,
        bestScore: bestAttempt ? Number(bestAttempt.score) : 0,
        secondsSpent: totalSeconds,
        completedLessonsCount: moduleLessonsProgress.filter((p: any) => p.reached_end).length,
      };
    });

    const totalSecondsSpent = progList.reduce((acc: number, p: any) => acc + (p.seconds_spent || 0), 0);
    const completedLessonsCount = progList.filter((p: any) => p.reached_end).length;
    const completedPdfCount = progList.filter((p: any) => p.lesson?.kind === "pdf" && p.reached_end).length;
    const completedVideoCount = progList.filter((p: any) => p.lesson?.kind === "video" && p.reached_end).length;
    const averageScore =
      attemptList.length > 0
        ? Math.round(attemptList.reduce((acc: number, a: any) => acc + Number(a.score), 0) / attemptList.length)
        : 0;

    return {
      user: {
        id: profile.id,
        name: profile.full_name || (email ? email.split("@")[0] : "Aluno"),
        email: email || `aluno-${profile.id.slice(0, 8)}@sos-saber.app`,
        photo: profile.avatar_url,
        city: profile.reference_city || "Graça",
        role: primaryRole,
        roles,
        status: (profile.status || "active") as "active" | "inactive" | "suspended" | "banned",
        suspendedUntil: profile.suspended_until,
        banReason: profile.ban_reason,
        isProtected: Boolean(profile.is_protected),
        createdAt: profile.created_at,
        lastSeenAt: profile.last_activity_date || profile.created_at,
        lastSignInAt,
        xp: profile.xp || 0,
        level: profile.level || 1,
      },
      stats: {
        totalSecondsSpent,
        totalHoursFormatted: `${Math.floor(totalSecondsSpent / 3600)}h ${Math.floor((totalSecondsSpent % 3600) / 60)}min`,
        completedModulesCount: modulesProgress.filter((m: any) => m.passed).length,
        totalModulesCount: modList.length || 8,
        completedLessonsCount,
        completedPdfCount,
        completedVideoCount,
        totalAttemptsCount: attemptList.length,
        averageScore,
        certificatesCount: certList.length,
      },
      modulesProgress,
      recentAttempts: attemptList,
      certificates: certList,
      auditLogs: auditList as Array<{ id: string; action: string; reason: string | null; created_at: string; actor_id: string }>,
    };
  });

// ==========================================
// 4. UPDATE USER ROLE
// ==========================================

export const updateUserRoleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        targetUserId: z.string().uuid(),
        newRole: z.enum(["student", "moderator", "editor", "super_admin"]),
        reason: z.string().optional(),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Guard protected account
    const isProtected = await isTargetAccountProtected(db, input.targetUserId);
    if (isProtected) {
      throw new Error("Esta conta é uma conta raiz protegida do sistema e não pode ser rebaixada ou modificada.");
    }

    // 2. Fetch current roles
    const { data: currentRoles } = await db
      .from("platform_user_roles")
      .select("role")
      .eq("user_id", input.targetUserId);

    const roleList: any[] = currentRoles || [];
    const previousRole = roleList[0]?.role || "student";

    // 3. Clear existing roles and insert new role
    await db
      .from("platform_user_roles")
      .delete()
      .eq("user_id", input.targetUserId);

    const { error: insertError } = await db
      .from("platform_user_roles")
      .insert({
        user_id: input.targetUserId,
        role: input.newRole,
      });

    if (insertError) throw new Error("Erro ao atualizar cargo: " + insertError.message);

    // 4. Record in audit log
    await recordAuditLog(db, {
      actorId: userId,
      targetUserId: input.targetUserId,
      action: "ROLE_CHANGE",
      previousValue: { role: previousRole },
      newValue: { role: input.newRole },
      reason: input.reason || "Alteração de cargo realizada pelo Super Admin",
    });

    // 5. Send notification to user
    const roleLabels: Record<string, string> = {
      student: "Aluno",
      moderator: "Moderador",
      editor: "Admin",
      super_admin: "Super Admin",
    };

    await db.from("user_notifications").insert({
      user_id: input.targetUserId,
      title: "Alteração de Cargo",
      body: `Seu cargo no S.O.S Saber foi atualizado para ${roleLabels[input.newRole]}.`,
      category: "security",
    });

    return { success: true, newRole: input.newRole };
  });

// ==========================================
// 5. SUSPEND OR BAN USER
// ==========================================

export const setUserStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        targetUserId: z.string().uuid(),
        status: z.enum(["active", "suspended", "banned"]),
        durationHours: z.number().optional(),
        reason: z.string().optional(),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Guard protected account
    const isProtected = await isTargetAccountProtected(db, input.targetUserId);
    if (isProtected) {
      throw new Error("A conta principal protegida não pode ser suspensa ou banida.");
    }

    // 2. Fetch current status
    const { data: currentProfile } = await db
      .from("profiles")
      .select("status")
      .eq("id", input.targetUserId)
      .maybeSingle();

    const previousStatus = currentProfile?.status || "active";

    let suspendedUntil: string | null = null;
    if (input.status === "suspended") {
      const hours = input.durationHours || 24;
      suspendedUntil = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    }

    // 3. Update profile
    const { error: updateError } = await db
      .from("profiles")
      .update({
        status: input.status,
        suspended_until: suspendedUntil,
        ban_reason: input.reason || null,
      })
      .eq("id", input.targetUserId);

    if (updateError) throw new Error("Erro ao alterar status: " + updateError.message);

    // 4. Invalidate sessions if service role is present
    if ((input.status === "suspended" || input.status === "banned") && process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.auth.admin.signOut(input.targetUserId);
      } catch (err) {
        console.error("Error signing out user:", err);
      }
    }

    // 5. Record in audit log
    const actionName =
      input.status === "banned"
        ? "USER_BANNED"
        : input.status === "suspended"
        ? "USER_SUSPENDED"
        : "USER_REACTIVATED";

    await recordAuditLog(db, {
      actorId: userId,
      targetUserId: input.targetUserId,
      action: actionName,
      previousValue: { status: previousStatus },
      newValue: { status: input.status, suspendedUntil },
      reason: input.reason || null,
    });

    // 6. Generate notification
    let notificationTitle = "Atualização de Conta";
    let notificationBody = "Sua conta foi reativada.";
    if (input.status === "suspended") {
      notificationTitle = "Conta Temporariamente Suspensa";
      notificationBody = `Sua conta foi suspensa até ${new Date(suspendedUntil!).toLocaleString()}.${
        input.reason ? ` Motivo: ${input.reason}` : ""
      }`;
    } else if (input.status === "banned") {
      notificationTitle = "Conta Banida";
      notificationBody = `Sua conta foi banida permanentemente.${
        input.reason ? ` Motivo: ${input.reason}` : ""
      }`;
    }

    await db.from("user_notifications").insert({
      user_id: input.targetUserId,
      title: notificationTitle,
      body: notificationBody,
      category: "security",
    });

    return { success: true, status: input.status };
  });

// ==========================================
// 6. SEND ADMIN NOTIFICATIONS
// ==========================================

export const sendAdminNotificationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        targetType: z.enum(["individual", "all", "role", "city", "filtered"]),
        targetUserId: z.string().uuid().optional(),
        targetRole: z.string().optional(),
        targetCity: z.string().optional(),
        targetStatus: z.string().optional(),
        title: z.string().min(2),
        body: z.string().min(2),
        category: z.string().default("announcement"),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    // 1. Determine target recipient profiles
    let targetProfilesQuery = db
      .from("profiles")
      .select("id, full_name, email, reference_city, status");

    if (input.targetType === "individual" && input.targetUserId) {
      targetProfilesQuery = targetProfilesQuery.eq("id", input.targetUserId);
    } else {
      if (input.targetCity && input.targetCity !== "all") {
        targetProfilesQuery = targetProfilesQuery.eq("reference_city", input.targetCity);
      }
      if (input.targetStatus && input.targetStatus !== "all") {
        targetProfilesQuery = targetProfilesQuery.eq("status", input.targetStatus as any);
      }
    }

    const { data: rawProfiles, error: profilesErr } = await targetProfilesQuery;
    if (profilesErr) {
      throw new Error("Erro ao consultar destinatários: " + profilesErr.message);
    }

    let recipientProfiles: any[] = rawProfiles || [];

    // Filter by role if requested
    if (input.targetType === "role" || (input.targetRole && input.targetRole !== "all")) {
      const targetRole = input.targetRole || "student";
      const userIds = recipientProfiles.map((p) => p.id);

      if (userIds.length > 0) {
        const { data: rolesData } = await db
          .from("platform_user_roles")
          .select("user_id, role")
          .in("user_id", userIds);

        const rolesMap = new Map<string, string[]>();
        (rolesData || []).forEach((r: any) => {
          if (!rolesMap.has(r.user_id)) rolesMap.set(r.user_id, []);
          rolesMap.get(r.user_id)!.push(r.role);
        });

        recipientProfiles = recipientProfiles.filter((p) => {
          const userRoles = rolesMap.get(p.id) || [];
          if (targetRole === "student") {
            return userRoles.length === 0 || userRoles.includes("student");
          }
          return userRoles.includes(targetRole);
        });
      }
    }

    if (recipientProfiles.length === 0) {
      throw new Error("Nenhum usuário foi encontrado para os critérios selecionados.");
    }

    // 2. Fetch role assignments to accurately interpolate {{cargo}}
    const recipientIds = recipientProfiles.map((p) => p.id);
    const { data: allUserRoles } = await db
      .from("platform_user_roles")
      .select("user_id, role")
      .in("user_id", recipientIds);

    const userRolesMap = new Map<string, string[]>();
    (allUserRoles || []).forEach((r: any) => {
      if (!userRolesMap.has(r.user_id)) userRolesMap.set(r.user_id, []);
      userRolesMap.get(r.user_id)!.push(r.role);
    });

    const roleLabels: Record<string, string> = {
      super_admin: "Super Admin",
      editor: "Admin",
      moderator: "Moderador",
      student: "Aluno",
    };

    const formattedDate = new Date().toLocaleDateString("pt-BR");

    // 3. Campaign log (admin_notifications)
    const { data: adminNotif } = await db
      .from("admin_notifications")
      .insert({
        sender_id: userId,
        target_filter: {
          targetType: input.targetType,
          targetRole: input.targetRole,
          targetCity: input.targetCity,
          targetStatus: input.targetStatus,
        },
        title: input.title,
        body: input.body,
        category: input.category,
        sent_count: recipientProfiles.length,
      })
      .select("id")
      .single();

    // 4. Interpolate variables PER RECIPIENT and batch insert into user_notifications
    const rowsToInsert = recipientProfiles.map((profile) => {
      const userRoles = userRolesMap.get(profile.id) || ["student"];
      const primaryRole = userRoles.includes("super_admin")
        ? "super_admin"
        : userRoles.includes("editor")
        ? "editor"
        : userRoles.includes("moderator")
        ? "moderator"
        : "student";

      const name = profile.full_name || (profile.email ? profile.email.split("@")[0] : "Aluno");
      const roleLabel = roleLabels[primaryRole] || "Aluno";

      const vars = {
        nome: name,
        cargo: roleLabel,
        data: formattedDate,
      };

      const interpolatedTitle = interpolateVariables(input.title, vars);
      const interpolatedBody = interpolateVariables(input.body, vars);

      return {
        user_id: profile.id,
        notification_id: adminNotif?.id || null,
        title: interpolatedTitle,
        body: interpolatedBody,
        category: input.category,
      };
    });

    const batchSize = 200;
    for (let i = 0; i < rowsToInsert.length; i += batchSize) {
      const batch = rowsToInsert.slice(i, i + batchSize);
      const { error: insertErr } = await db.from("user_notifications").insert(batch);
      if (insertErr) {
        console.error("[sendAdminNotificationFn Insert Error]:", insertErr);
      }
    }

    // 5. Audit log
    await recordAuditLog(db, {
      actorId: userId,
      action: "NOTIFICATION_SENT",
      newValue: {
        title: input.title,
        recipientCount: recipientProfiles.length,
        targetType: input.targetType,
      },
      reason: `Notificação enviada para ${recipientProfiles.length} usuário(s)`,
    });

    return { success: true, count: recipientProfiles.length };
  });

// ==========================================
// 7. GET AUDIT LOGS
// ==========================================

export const getAdminAuditLogsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        action: z.string().optional().default("all"),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(5).max(100).default(20),
      })
      .parse(data)
  )
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdminRole(supabase, userId);

    const db = await getDbClient(supabase);

    let query = db
      .from("admin_audit_logs")
      .select("id, actor_id, target_user_id, action, previous_value, new_value, reason, created_at, metadata", {
        count: "exact",
      });

    if (input.action !== "all") {
      query = query.eq("action", input.action);
    }

    const from = (input.page - 1) * input.pageSize;
    const to = from + input.pageSize - 1;

    query = query.order("created_at", { ascending: false }).range(from, to);

    const { data: rawLogs, count, error } = await query;
    if (error) throw new Error("Erro ao consultar logs de auditoria: " + error.message);

    const logs: any[] = rawLogs || [];

    // Enrich actor and target user names
    const allUserIds = Array.from(
      new Set(
        [...logs.map((l: any) => l.actor_id), ...logs.map((l: any) => l.target_user_id).filter(Boolean)]
      )
    );

    let namesMap: Record<string, string> = {};
    if (allUserIds.length > 0) {
      const { data: profiles } = await db
        .from("profiles")
        .select("id, full_name")
        .in("id", allUserIds as string[]);

      (profiles || []).forEach((p: any) => {
        namesMap[p.id] = p.full_name || "Usuário";
      });
    }

    const enrichedLogs = logs.map((l: any) => ({
      id: l.id,
      action: l.action,
      actorId: l.actor_id,
      actorName: namesMap[l.actor_id] || "Super Admin",
      targetUserId: l.target_user_id,
      targetUserName: l.target_user_id ? namesMap[l.target_user_id] || "Aluno" : null,
      previousValue: l.previous_value,
      newValue: l.new_value,
      reason: l.reason,
      createdAt: l.created_at,
    }));

    return {
      logs: enrichedLogs,
      totalCount: count || 0,
      page: input.page,
      pageSize: input.pageSize,
      totalPages: Math.ceil((count || 0) / input.pageSize),
    };
  });

// ==========================================
// 8. USER INBOX NOTIFICATIONS
// ==========================================

export const getUserInboxNotificationsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UserInboxNotification[]> => {
    const { supabase, userId } = context;

    const { data: notifs, error } = await supabase
      .from("user_notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !notifs) return [];

    // Fallback profile fetching for legacy notification rows containing raw {{nome}}
    let userName = "Aluno";
    try {
      const { data: profile } = await (supabase as any)
        .from("profiles")
        .select("full_name, email")
        .eq("id", userId)
        .maybeSingle();

      if (profile) {
        userName = profile.full_name || (profile.email ? profile.email.split("@")[0] : "Aluno");
      }
    } catch {
      // Ignore
    }

    const formattedDate = new Date().toLocaleDateString("pt-BR");

    return notifs.map((n: any) => ({
      ...n,
      title: interpolateVariables(n.title || "", { nome: userName, data: formattedDate }),
      body: interpolateVariables(n.body || "", { nome: userName, data: formattedDate }),
    })) as UserInboxNotification[];
  });

export const markNotificationAsReadFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ notificationId: z.string().uuid() }).parse(data))
  .handler(async ({ data: input, context }) => {
    const { supabase, userId } = context;

    await supabase
      .from("user_notifications")
      .update({ read: true, read_at: new Date().toISOString() })
      .eq("id", input.notificationId)
      .eq("user_id", userId);

    return { success: true };
  });

export const markAllNotificationsAsReadFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    await supabase
      .from("user_notifications")
      .update({ read: true, read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("read", false);

    return { success: true };
  });
