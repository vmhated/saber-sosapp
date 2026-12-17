import { supabase } from "@/integrations/supabase/client";
import type {
  Certificate,
  Lesson,
  LessonProgress,
  Module,
  PlatformRole,
  Question,
  QuickReference,
  QuizAttempt,
  Tip,
  LessonActivity,
  ModuleReview,
  ContentReference,
  LessonStepProgress,
  EmergencyService,
  Achievement,
  AdminInvite,
} from "./platform";

import type { AchievementKey } from "./gamification";

import { z } from "zod";

// bridge to untyped platform tables while schema generation is pending
const db = supabase as unknown as {
  from: <T = any>(
    table: string,
  ) => {
    select: (columns?: string) => any;
    insert: (values: any) => any;
    update: (values: any) => any;
    upsert: (values: any, options?: any) => any;
    delete: () => any;
    eq: (column: string, value: any) => any;
    order: (column: string, options?: any) => any;
    limit: (count: number) => any;
    single: () => any;
    maybeSingle: () => any;
  };
};

export const qk = {
  role: (userId?: string) => ["platform-role", userId ?? "anon"] as const,
  modules: (all = false) => ["modules", all] as const,
  module: (slug: string) => ["module", slug] as const,
  lessons: (moduleId?: string) => ["lessons", moduleId ?? "all"] as const,
  lesson: (moduleSlug: string, lessonSlug: string) => ["lesson", moduleSlug, lessonSlug] as const,
  progress: (userId?: string) => ["lesson-progress", userId ?? "anon"] as const,
  attempts: (userId?: string) => ["quiz-attempts", userId ?? "anon"] as const,
  questions: (moduleId?: string) => ["questions", moduleId ?? "all"] as const,
  quickRef: () => ["quick-reference"] as const,
  tips: (all = false) => ["tips", all] as const,
  certificates: (userId?: string) => ["certificates", userId ?? "anon"] as const,
  reviews: () => ["content-reviews"] as const,
  adminStats: () => ["admin-stats"] as const,
  people: () => ["platform-people"] as const,
  achievements: (userId?: string) => ["user-achievements", userId ?? "anon"] as const,
  invites: () => ["admin-invites"] as const,
  invite: (token: string) => ["admin-invite", token] as const,
  history: () => ["content-history"] as const,
  testerOverrides: (userId?: string) => ["tester-overrides", userId ?? "anon"] as const,
};

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return (data ?? []) as T;
}

export async function fetchRoles(userId: string): Promise<PlatformRole[]> {
  const res = await db.from("platform_user_roles").select("role").eq("user_id", userId);
  const rows = unwrap<{ role: PlatformRole }[]>(res);
  return rows.length ? rows.map((r) => r.role) : ["student"];
}

export async function fetchModules(includeUnpublished = false): Promise<Module[]> {
  let query = db.from("modules").select("*").order("order_index");
  if (!includeUnpublished) query = query.eq("status", "published");
  return unwrap<Module[]>(await query);
}

export async function fetchModuleBySlug(slug: string): Promise<Module | null> {
  const res = await db.from("modules").select("*").eq("slug", slug).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as Module | null;
}

export async function fetchLessons(
  moduleId?: string,
  includeUnpublished = false,
): Promise<Lesson[]> {
  let query = db.from("lessons").select("*").order("order_index");
  if (moduleId) query = query.eq("module_id", moduleId);
  if (!includeUnpublished) query = query.eq("status", "published");
  return unwrap<Lesson[]>(await query);
}

export async function fetchProgress(userId: string): Promise<LessonProgress[]> {
  return unwrap<LessonProgress[]>(
    await db.from("lesson_progress").select("*").eq("user_id", userId),
  );
}

export async function upsertProgress(input: {
  userId: string;
  lessonId: string;
  moduleId: string;
  secondsSpent?: number;
  videoPosition?: number;
  reachedEnd?: boolean;
  completed?: boolean;
}) {
  const payload: Record<string, unknown> = {
    user_id: input.userId,
    lesson_id: input.lessonId,
    module_id: input.moduleId,
    last_seen_at: new Date().toISOString(),
  };
  if (input.secondsSpent !== undefined) payload.seconds_spent = input.secondsSpent;
  if (input.videoPosition !== undefined)
    payload.video_position_seconds = Math.floor(input.videoPosition);
  if (input.reachedEnd !== undefined) payload.reached_end = input.reachedEnd;
  if (input.completed) payload.completed_at = new Date().toISOString();
  const res = await db
    .from("lesson_progress")
    .upsert(payload, { onConflict: "user_id,lesson_id" })
    .select()
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as LessonProgress;
}

export async function fetchQuestions(
  moduleId: string,
  includeInactive = false,
): Promise<Question[]> {
  // Students receive questions WITHOUT the answer key (correct_index/explanation).
  const res = await (db as any).rpc("get_module_questions", { _module_id: moduleId });
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as Question[];
}

export async function fetchAllQuestions(): Promise<Question[]> {
  return unwrap<Question[]>(
    await db.from("questions").select("*").order("created_at", { ascending: false }),
  );
}

export async function fetchAttempts(userId: string): Promise<QuizAttempt[]> {
  return unwrap<QuizAttempt[]>(
    await db
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  );
}

/** Grading happens server-side; the client only submits the chosen option per question. */
export async function submitQuizAttempt(
  moduleId: string,
  answers: { question_id: string; chosen: number }[],
) {
  const res = await (db as any).rpc("submit_quiz_attempt", {
    _module_id: moduleId,
    _answers: answers,
  });
  if (res.error) throw new Error(res.error.message);
  return res.data as QuizAttempt;
}

export async function fetchQuickReference(includeUnpublished = false): Promise<QuickReference[]> {
  let query = db.from("quick_reference").select("*").order("title");
  if (!includeUnpublished) query = query.eq("status", "published");
  return unwrap<QuickReference[]>(await query);
}

export async function fetchTips(includeInactive = false): Promise<Tip[]> {
  let query = db.from("tips").select("*").order("created_at", { ascending: false });
  if (!includeInactive) query = query.eq("active", true);
  return unwrap<Tip[]>(await query);
}

export async function fetchCertificates(
  userId: string,
): Promise<(Certificate & { module_title?: string })[]> {
  const res = await db
    .from("certificates")
    .select("*, modules(title)")
    .eq("user_id", userId)
    .in("status", ["active", "demo"])
    .order("issued_at", { ascending: false });

  if (res.error) throw new Error(res.error.message);

  return (res.data ?? []).map((cert: any) => ({
    ...cert,
    module_title: cert.modules?.title || cert.module_name_snapshot,
  }));
}

export async function fetchAchievements(userId: string): Promise<Achievement[]> {
  return unwrap<Achievement[]>(
    await db
      .from("user_achievements")
      .select("*")
      .eq("user_id", userId)
      .order("unlocked_at", { ascending: false }),
  );
}

export interface TesterOverridesRow {
  xp: number;
  achievement_keys: string[];
}

/** Ajustes do modo de teste do Testador logado; null quando ele não definiu nenhum. */
export async function fetchTesterOverrides(userId: string): Promise<TesterOverridesRow | null> {
  const res = await db
    .from("tester_overrides")
    .select("xp, achievement_keys")
    .eq("user_id", userId)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return (res.data as TesterOverridesRow | null) ?? null;
}

export interface TesterModeInput {
  xp: number;
  achievementKeys: AchievementKey[];
  moduleIds: string[];
  includeFinal: boolean;
}

/** Grava os ajustes e troca os certificados de demonstração pelos marcados. */
export async function applyTesterMode(userId: string, input: TesterModeInput): Promise<void> {
  const saved = await db.from("tester_overrides").upsert(
    {
      user_id: userId,
      xp: input.xp,
      achievement_keys: input.achievementKeys,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (saved.error) throw new Error(saved.error.message);

  const res = await (db as any).rpc("tester_set_demo_certificates", {
    p_module_ids: input.moduleIds,
    p_include_final: input.includeFinal,
  });
  if (res.error) throw new Error(res.error.message);
}

/** Apaga os ajustes e os certificados de demonstração do Testador logado. */
export async function resetTesterMode(): Promise<void> {
  const res = await (db as any).rpc("tester_reset");
  if (res.error) throw new Error(res.error.message);
}

/**
 * Emite o certificado do módulo para o usuário logado. Elegibilidade, nota e
 * tempo são calculados no servidor; reemitir devolve o certificado existente.
 */
export async function issueModuleCertificate(moduleId: string): Promise<Certificate | null> {
  const res = await (db as any).rpc("issue_module_certificate", { p_module_id: moduleId });
  if (res.error) throw new Error(res.error.message);
  return (res.data?.certificate ?? null) as Certificate | null;
}

export async function fetchProfile(userId: string) {
  const res = await db
    .from("profiles")
    .select(
      "id, full_name, avatar_url, department, reference_city, xp, level, current_streak, longest_streak",
    )
    .eq("id", userId)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    department: string | null;
    reference_city: string | null;
    xp: number;
    level: number;
    current_streak: number;
    longest_streak: number;
  } | null;
}

export async function saveProfile(
  userId: string,
  values: {
    full_name?: string | null;
    avatar_url?: string | null;
    reference_city?: string | null;
    department?: string | null;
  },
) {
  const res = await db
    .from("profiles")
    .upsert({ id: userId, ...values })
    .select()
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function fetchHistory() {
  // content_history.user_id references auth.users, not profiles, so PostgREST
  // cannot embed profiles; resolve author names with a second query instead.
  const res = await db
    .from("content_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (res.error) throw new Error(res.error.message);
  const rows = (res.data ?? []) as Array<Record<string, unknown> & { user_id: string }>;
  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const names = new Map<string, string | null>();
  if (userIds.length > 0) {
    const people = await db.from("profiles").select("id, full_name").in("id", userIds);
    const list = (people.data ?? []) as Array<{ id: string; full_name: string | null }>;
    for (const p of list) names.set(p.id, p.full_name);
  }
  return rows.map((r) => ({ ...r, profiles: { full_name: names.get(r.user_id) ?? null } }));
}

/* ---------- generic admin CRUD ---------- */

export async function createRow(table: string, values: Record<string, unknown>) {
  const res = await db.from(table).insert(values).select().single();
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function updateRow(table: string, id: string, values: Record<string, unknown>) {
  const res = await db.from(table).update(values).eq("id", id).select().maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function deleteRow(table: string, id: string) {
  const res = await db.from(table).delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
}

export async function logReview(input: {
  entity: string;
  entityId: string;
  entityTitle: string;
  action: string;
  notes?: string;
  actor: string;
}) {
  const res = await db.from("content_reviews").insert({
    entity: input.entity,
    entity_id: input.entityId,
    entity_title: input.entityTitle,
    action: input.action,
    notes: input.notes ?? null,
    actor: input.actor,
  });
  if (res.error) throw new Error(res.error.message);
}

export async function fetchReviews() {
  return unwrap<
    {
      id: string;
      entity: string;
      entity_id: string;
      entity_title: string | null;
      action: string;
      notes: string | null;
      actor: string | null;
      created_at: string;
    }[]
  >(
    await db
      .from("content_reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  );
}

export async function fetchAdminStats() {
  const [modules, lessons, attempts, certificates, progress, questions, people] = await Promise.all(
    [
      db.from("modules").select("id, title, slug, status"),
      db.from("lessons").select("id, title, module_id, status, kind"),
      db.from("quiz_attempts").select("id, module_id, score, passed, created_at"),
      db.from("certificates").select("id, kind, issued_at"),
      db
        .from("lesson_progress")
        .select("lesson_id, module_id, user_id, seconds_spent, completed_at"),
      db.from("questions").select("id, module_id, active"),
      db.from("profiles").select("id, full_name, avatar_url, created_at"),
    ],
  );
  return {
    modules: (modules.data ?? []) as { id: string; title: string; slug: string; status: string }[],
    lessons: (lessons.data ?? []) as {
      id: string;
      title: string;
      module_id: string;
      status: string;
      kind: string;
    }[],
    attempts: (attempts.data ?? []) as {
      id: string;
      module_id: string;
      score: number;
      passed: boolean;
      created_at: string;
    }[],
    certificates: (certificates.data ?? []) as { id: string; kind: string; issued_at: string }[],
    progress: (progress.data ?? []) as {
      lesson_id: string;
      module_id: string;
      user_id: string;
      seconds_spent: number;
      completed_at: string | null;
    }[],
    questions: (questions.data ?? []) as { id: string; module_id: string; active: boolean }[],
    people: (people.data ?? []) as {
      id: string;
      full_name: string | null;
      avatar_url: string | null;
      created_at: string;
    }[],
  };
}

export async function fetchPeople() {
  const [profiles, roles] = await Promise.all([
    db
      .from("profiles")
      .select("id, full_name, avatar_url, created_at")
      .order("created_at", { ascending: false }),
    db.from("platform_user_roles").select("user_id, role"),
  ]);
  const roleMap = new Map<string, PlatformRole[]>();
  for (const r of (roles.data ?? []) as { user_id: string; role: PlatformRole }[]) {
    roleMap.set(r.user_id, [...(roleMap.get(r.user_id) ?? []), r.role]);
  }
  return (
    (profiles.data ?? []) as {
      id: string;
      full_name: string | null;
      avatar_url: string | null;
      created_at: string;
    }[]
  ).map((p) => ({
    ...p,
    roles: roleMap.get(p.id) ?? (["student"] as PlatformRole[]),
  }));
}

export async function setUserRole(userId: string, role: PlatformRole) {
  const del = await db.from("platform_user_roles").delete().eq("user_id", userId);
  if (del.error) throw new Error(del.error.message);
  const res = await db.from("platform_user_roles").insert({ user_id: userId, role });
  if (res.error) throw new Error(res.error.message);
}

/* ---------- invite system ---------- */

export async function fetchInvites() {
  const res = await db.from("admin_invites").select("*").order("created_at", { ascending: false });
  return unwrap<AdminInvite[]>(res);
}

export async function createInvite(
  email: string,
  fullName: string,
  role: PlatformRole,
  invitedBy: string,
) {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const res = await db
    .from("admin_invites")
    .insert({
      email,
      full_name: fullName,
      role,
      invited_by: invitedBy,
      token,
      status: "pending",
    })
    .select()
    .single();

  if (res.error) throw new Error(res.error.message);
  return res.data as AdminInvite;
}

export async function fetchInviteByToken(token: string) {
  // Invites are no longer publicly readable; a secure server function validates the token.
  const res = await (db as any).rpc("get_invite_by_token", { _token: token });
  if (res.error) throw new Error(res.error.message);
  const row = Array.isArray(res.data) ? res.data[0] : res.data;
  return (row ?? null) as AdminInvite | null;
}

/* ---------- educational structure queries ---------- */

export async function fetchLessonActivities(lessonId: string): Promise<LessonActivity[]> {
  // Answer key is never sent to the client; it is checked server-side after submission.
  const res = await (db as any).rpc("get_lesson_activities", { _lesson_id: lessonId });
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as LessonActivity[];
}

/** Server-side answer check for a lesson activity. */
export async function checkLessonActivity(activityId: string, chosen: number) {
  const res = await (db as any).rpc("check_lesson_activity", {
    _activity_id: activityId,
    _chosen: chosen,
  });
  if (res.error) throw new Error(res.error.message);
  const row = Array.isArray(res.data) ? res.data[0] : res.data;
  return (row ?? { correct: false, correct_index: -1, explanation: null }) as {
    correct: boolean;
    correct_index: number;
    explanation: string | null;
  };
}

export async function fetchModuleReview(moduleId: string): Promise<ModuleReview | null> {
  const res = await db.from("module_reviews").select("*").eq("module_id", moduleId).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as ModuleReview | null;
}

export async function fetchContentReferences(
  entity: string,
  entityId: string,
): Promise<ContentReference[]> {
  const res = await db
    .from("content_references")
    .select("*")
    .eq("entity", entity)
    .eq("entity_id", entityId)
    .eq("status", "published");
  return unwrap<ContentReference[]>(res);
}

export async function fetchLessonStepProgress(
  userId: string,
  lessonId: string,
): Promise<LessonStepProgress[]> {
  const res = await db
    .from("lesson_step_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("lesson_id", lessonId);
  return unwrap<LessonStepProgress[]>(res);
}

export async function upsertLessonStepProgress(input: {
  userId: string;
  lessonId: string;
  moduleId: string;
  step: string;
  secondsSpent?: number;
  pagesRead?: number;
  totalPages?: number;
  payload?: Record<string, any>;
  completed?: boolean;
}) {
  const payload: Record<string, unknown> = {
    user_id: input.userId,
    lesson_id: input.lessonId,
    module_id: input.moduleId,
    step: input.step,
    updated_at: new Date().toISOString(),
  };
  if (input.secondsSpent !== undefined) payload.seconds_spent = input.secondsSpent;
  if (input.pagesRead !== undefined) payload.pages_read = input.pagesRead;
  if (input.totalPages !== undefined) payload.total_pages = input.totalPages;
  if (input.payload !== undefined) payload.payload = input.payload;
  if (input.completed) payload.completed_at = new Date().toISOString();

  const res = await db
    .from("lesson_step_progress")
    .upsert(payload, { onConflict: "user_id,lesson_id,step" })
    .select()
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as LessonStepProgress;
}

/* ---------- lesson completion (validated server-side) ---------- */

/** Registers that the student opened the lesson; starts the server-side study clock. */
export async function startLesson(lessonId: string) {
  const res = await (db as any).rpc("start_lesson", { p_lesson_id: lessonId });
  if (res.error) throw new Error(res.error.message);
}

/** Completes the "video" or "interaction" step; the server checks the elapsed time. */
export async function completeLessonStep(lessonId: string, step: "video" | "interaction") {
  const res = await (db as any).rpc("complete_lesson_step", {
    p_lesson_id: lessonId,
    p_step: step,
  });
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? { completed: false, remaining_seconds: 0 }) as {
    completed: boolean;
    remaining_seconds: number;
  };
}

/** Marks the lesson as completed once video and activity are done. */
export async function completeLesson(lessonId: string) {
  const res = await (db as any).rpc("complete_lesson", { p_lesson_id: lessonId });
  if (res.error) throw new Error(res.error.message);
}

/** Marks the module review as completed once every lesson is done. */
export async function completeModuleReview(moduleId: string) {
  const res = await (db as any).rpc("complete_module_review", { p_module_id: moduleId });
  if (res.error) throw new Error(res.error.message);
}

export async function fetchEmergencyServices(city?: string): Promise<EmergencyService[]> {
  let query = db.from("emergency_services").select("*").eq("status", "active");
  if (city) query = query.eq("reference_city", city);
  const res = await query.order("verified", { ascending: false }).order("name");
  return unwrap<EmergencyService[]>(res);
}

export async function searchNearbyServices(
  lat: number,
  lng: number,
  radiusKm: number = 20,
): Promise<EmergencyService[]> {
  // In a real Google Maps integration, this would call a server function.
  // For now, we fetch verified services and could potentially filter by distance.
  const res = await db.from("emergency_services").select("*").eq("status", "active");
  return unwrap<EmergencyService[]>(res);
}

export interface SearchResult {
  id: string;
  type: "MODULE" | "LESSON" | "QUICK_REF";
  title: string;
  description: string;
  category?: string;
  moduleTitle?: string;
  slug?: string;
  moduleSlug?: string;
  lessonSlug?: string;
  url: string;
}

export async function globalSearch(query: string): Promise<SearchResult[]> {
  if (!query || query.trim().length < 2) return [];

  const q = query.toLowerCase();
  const [modules, lessons, quickRef] = await Promise.all([
    db.from("modules").select("*").eq("status", "published"),
    db.from("lessons").select("*, modules(slug, title)").eq("status", "published"),
    db.from("quick_reference").select("*").eq("status", "published"),
  ]);

  const results: SearchResult[] = [];

  for (const m of modules.data ?? []) {
    if (m.title.toLowerCase().includes(q) || m.summary?.toLowerCase().includes(q)) {
      results.push({
        id: m.id,
        type: "MODULE",
        title: m.title,
        description: m.summary || "",
        slug: m.slug,
        url: `/modulos/${m.slug}`,
      });
    }
  }

  for (const l of lessons.data ?? []) {
    if (l.title.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q)) {
      results.push({
        id: l.id,
        type: "LESSON",
        title: l.title,
        description: l.description || "",
        moduleTitle: l.modules?.title,
        moduleSlug: l.modules?.slug,
        lessonSlug: l.slug,
        url: `/modulos/${l.modules?.slug}/aula/${l.slug}`,
      });
    }
  }

  for (const qr of quickRef.data ?? []) {
    if (qr.title.toLowerCase().includes(q) || qr.summary?.toLowerCase().includes(q)) {
      results.push({
        id: qr.id,
        type: "QUICK_REF",
        title: qr.title,
        description: qr.summary || "",
        category: qr.category,
        url: `/consulta`,
      });
    }
  }

  return results;
}
