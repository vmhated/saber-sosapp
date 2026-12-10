import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ensureSuperAdmin } from "./cms.server";
import { extractYoutubeId, normalizeYoutubeUrl } from "./youtube";
import { ACTIVE_LESSON_STEPS } from "./lesson-steps";

const contentStatusSchema = z.enum(["draft", "in_review", "approved", "published", "rejected"]);

const moduleUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  summary: z.string().max(2000).nullable().optional(),
  description: z.string().max(10000).nullable().optional(),
  icon: z.string().max(100).nullable().optional(),
  order_index: z.number().int().min(0).optional(),
  status: contentStatusSchema.optional(),
  estimated_minutes: z.number().int().min(0).optional(),
  objectives: z.array(z.string()).optional(),
  level: z.string().max(60).optional(),
  category: z.string().max(100).nullable().optional(),
  cover_url: z.string().max(2000).nullable().optional(),
  tags: z.array(z.string()).nullable().optional(),
  intro_text: z.string().max(20000).nullable().optional(),
  additional_info: z.string().max(20000).nullable().optional(),
  prerequisites: z.array(z.string()).nullable().optional(),
});

const lessonUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().max(10000).nullable().optional(),
  objective: z.string().max(2000).nullable().optional(),
  kind: z.literal("video").optional(),
  video_url: z.string().max(2000).nullable().optional(),
  video_duration_seconds: z.number().int().min(0).nullable().optional(),
  cover_url: z.string().max(2000).nullable().optional(),
  order_index: z.number().int().min(0).optional(),
  status: contentStatusSchema.optional(),
  objectives: z.array(z.string()).optional(),
  tags: z.array(z.string()).nullable().optional(),
  is_required: z.boolean().nullable().optional(),
  availability: z.string().max(60).nullable().optional(),
});

const retiredLessonFields = new Set([
  "content_md",
  "pdf_url",
  "materials",
  "pdf_pages",
  "pdf_download_allowed",
  "pdf_last_page_min_seconds",
]);

function pickDefined<T extends Record<string, unknown>>(source: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(source) as Array<keyof T>) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

export const getYoutubeMetadata = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const videoId = extractYoutubeId(data.url);
    if (!videoId) throw new Error("Link do YouTube inválido ou não suportado.");

    return {
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      title: "Vídeo do YouTube detectado",
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      status: "valid",
    };
  });

export const updateModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid(),
        updates: moduleUpdateSchema,
        summary: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: current } = await supabase.from("modules").select("*").eq("id", data.id).single();
    const safeUpdates = { ...pickDefined(data.updates), updated_at: new Date().toISOString() };
    const { data: updated, error } = await supabase
      .from("modules")
      .update(safeUpdates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;
    await supabase.from("content_history").insert({
      entity_type: "module",
      entity_id: data.id,
      user_id: userId,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualização de módulo",
    });
    return updated;
  });

export const updateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid(),
        updates: lessonUpdateSchema,
        summary: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: current } = await supabase.from("lessons").select("*").eq("id", data.id).single();
    const updates: Record<string, unknown> = pickDefined(data.updates);

    if ("video_url" in updates) {
      const raw =
        typeof updates.video_url === "string" ? updates.video_url.trim() : updates.video_url;
      if (!raw) {
        updates.video_url = null;
      } else {
        const normalized = normalizeYoutubeUrl(String(raw));
        if (!normalized) throw new Error("Link do YouTube inválido ou não suportado.");
        updates.video_url = normalized;
      }
    }

    updates.kind = "video";
    updates.required_steps = [...ACTIVE_LESSON_STEPS];
    updates.updated_at = new Date().toISOString();

    const { data: updated, error } = await supabase
      .from("lessons")
      .update(updates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;
    await supabase.from("content_history").insert({
      entity_type: "lesson",
      entity_id: data.id,
      user_id: userId,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualização de aula",
    });
    return updated;
  });

export const createLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        module_id: z.string().uuid(),
        lesson: z.object({
          title: z.string(),
          slug: z.string(),
          kind: z.literal("video").optional(),
          description: z.string().optional(),
          order_index: z.number().optional(),
          status: z.enum(["draft", "published"]).optional(),
        }),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: created, error } = await supabase
      .from("lessons")
      .insert({
        ...data.lesson,
        kind: "video",
        required_steps: [...ACTIVE_LESSON_STEPS],
        module_id: data.module_id,
        created_by: userId,
      } as any)
      .select()
      .single();

    if (error) throw error;
    await supabase.from("content_history").insert({
      entity_type: "lesson",
      entity_id: created.id,
      user_id: userId,
      change_type: "create",
      snapshot: created as any,
      summary: "Criação de aula",
    });
    return created;
  });

export const restoreContentVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ historyId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: history, error: historyError } = await supabase
      .from("content_history")
      .select("*")
      .eq("id", data.historyId)
      .single();

    if (historyError || !history) throw new Error("Registro de histórico não encontrado.");
    const entityType = history.entity_type;
    const entityId = history.entity_id;
    const snapshot = history.snapshot as Record<string, unknown> | null;
    if (!snapshot) throw new Error("Snapshot inválido para restauração.");

    const updates: Record<string, unknown> = {};
    Object.keys(snapshot).forEach((key) => {
      if (
        !["id", "created_at", "updated_at"].includes(key) &&
        !(entityType === "lesson" && retiredLessonFields.has(key))
      ) {
        updates[key] = snapshot[key];
      }
    });

    if (entityType === "lesson") {
      updates.kind = "video";
      updates.required_steps = [...ACTIVE_LESSON_STEPS];
    }

    const table = entityType === "lesson" ? "lessons" : "modules";
    const { data: updated, error: updateError } = await (supabase.from(table as any) as any)
      .update(updates)
      .eq("id", entityId)
      .select()
      .single();

    if (updateError) throw updateError;
    await supabase.from("content_history").insert({
      entity_type: entityType,
      entity_id: entityId,
      user_id: userId,
      change_type: "restore",
      snapshot: snapshot as any,
      summary: `Restaurou versão de ${formatDate(history.created_at)}`,
    });
    return updated;
  });

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const duplicateModuleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), newTitle: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);
    const { data: newId, error } = await (supabase as any).rpc("duplicate_module", {
      _module_id: data.id,
      _new_title: data.newTitle,
      _user_id: userId,
    });
    if (error) throw error;
    return { id: newId };
  });
