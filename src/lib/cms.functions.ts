import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ensureSuperAdmin } from "./cms.server";
import { supabase } from "@/integrations/supabase/client";
import { extractYoutubeId, normalizeYoutubeUrl } from "./youtube";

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
  kind: z.enum(["text", "video", "pdf"]).optional(),
  content_md: z.string().max(100000).nullable().optional(),
  video_url: z.string().max(2000).nullable().optional(),
  video_duration_seconds: z.number().int().min(0).nullable().optional(),
  pdf_url: z.string().max(2000).nullable().optional(),
  cover_url: z.string().max(2000).nullable().optional(),
  materials: z.array(z.unknown()).optional(),
  order_index: z.number().int().min(0).optional(),
  status: contentStatusSchema.optional(),
  objectives: z.array(z.string()).optional(),
  required_steps: z.array(z.string()).optional(),
  pdf_pages: z.number().int().min(0).nullable().optional(),
  tags: z.array(z.string()).nullable().optional(),
  is_required: z.boolean().nullable().optional(),
  availability: z.string().max(60).nullable().optional(),
  pdf_download_allowed: z.boolean().nullable().optional(),
  pdf_last_page_min_seconds: z.number().int().min(0).nullable().optional(),
});

const lessonSituationUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  scenario: z.string().max(20000).optional(),
  image_url: z.string().max(2000).nullable().optional(),
  elements: z.array(z.unknown()).optional(),
  explanation: z.string().max(20000).nullable().optional(),
  order_index: z.number().int().min(0).optional(),
});

const lessonIllustrationUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  image_url: z.string().max(2000).optional(),
  order_index: z.number().int().min(0).nullable().optional(),
});

const lessonSectionUpdateSchema = z.object({
  type: z.string().min(1).max(60).optional(),
  title: z.string().max(200).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  order_index: z.number().int().min(0).nullable().optional(),
  is_active: z.boolean().nullable().optional(),
  is_required: z.boolean().nullable().optional(),
});

const lessonSubtopicUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  content_md: z.string().max(100000).nullable().optional(),
  image_url: z.string().max(2000).nullable().optional(),
  order_index: z.number().int().min(0).nullable().optional(),
  status: z.string().max(40).nullable().optional(),
});

function pickDefined<T extends Record<string, unknown>>(source: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(source) as Array<keyof T>) {
    if (source[key] !== undefined) {
      out[key] = source[key];
    }
  }
  return out;
}

/** Extract YouTube videoId from any supported URL format or direct ID. */
export function extractYoutubeVideoId(url: string): string | null {
  const cleanUrl = url.trim();
  if (cleanUrl.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(cleanUrl)) {
    return cleanUrl;
  }
  const regExp = /^.*(?:(?:youtu\.be\/|v\/|vi\/|u\/\w\/|embed\/|shorts\/)|(?:(?:watch)?\?v(?:i)?=|\&v(?:i)?=))([^#\&\?]*).*/;
  const match = cleanUrl.match(regExp);
  return match && match[1].length === 11 ? match[1] : null;
}

export const getYoutubeMetadata = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const videoId = extractYoutubeId(data.url);

    if (!videoId) {
      throw new Error("Link do YouTube inválido ou não suportado.");
    }

    return {
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      title: "Vídeo do YouTube detectado",
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      status: "valid"
    };
  });

export const getLessonPdfUrl = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ lessonId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    const { data: lesson, error } = await supabase
      .from("lessons")
      .select("pdf_url")
      .eq("id", data.lessonId)
      .maybeSingle();

    if (error || !lesson) {
      throw new Error("Aula ou PDF não encontrado ou você não tem permissão para acessá-lo.");
    }

    if (!lesson.pdf_url) {
      throw new Error("Nenhum material em PDF está configurado para esta aula.");
    }

    if (lesson.pdf_url.startsWith("http://") || lesson.pdf_url.startsWith("https://")) {
      return { url: lesson.pdf_url };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    
    let filePath = lesson.pdf_url;
    if (filePath.startsWith("pdfs/")) {
      filePath = filePath.replace("pdfs/", "");
    }

    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from("pdfs")
      .createSignedUrl(filePath, 3600);

    if (signedError || !signedData?.signedUrl) {
      throw new Error("Erro ao gerar link de acesso seguro ao PDF.");
    }

    return { url: signedData.signedUrl };
  });

export const updateModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: moduleUpdateSchema,
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: current } = await supabase
      .from("modules")
      .select("*")
      .eq("id", data.id)
      .single();

    const safeUpdates = {
      ...pickDefined(data.updates),
      updated_at: new Date().toISOString(),
    };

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
      summary: data.summary || "Atualização de módulo"
    });

    return updated;
  });

export const updateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: lessonUpdateSchema,
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: current } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", data.id)
      .single();

    const updates: Record<string, unknown> = pickDefined(data.updates);

    // Normaliza / valida a URL de vídeo antes de persistir
    if ("video_url" in updates) {
      const raw = typeof updates.video_url === "string" ? updates.video_url.trim() : updates.video_url;
      if (!raw) {
        updates.video_url = null;
      } else {
        const normalized = normalizeYoutubeUrl(String(raw));
        if (!normalized) throw new Error("Link do YouTube inválido ou não suportado.");
        updates.video_url = normalized;
      }
    }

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
      summary: data.summary || "Atualização de aula"
    });

    return updated;
  });

export const createLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    module_id: z.string().uuid(),
    lesson: z.object({
      title: z.string(),
      slug: z.string(),
      kind: z.enum(["text", "video", "pdf"]).optional(),
      description: z.string().optional(),
      order_index: z.number().optional(),
      status: z.enum(["draft", "published"]).optional(),
    })
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: created, error } = await supabase
      .from("lessons")
      .insert({
        ...data.lesson,
        module_id: data.module_id,
        created_by: userId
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
      summary: "Criação de aula"
    });

    return created;
  });

export const restoreContentVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    historyId: z.string().uuid()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await ensureSuperAdmin(supabase, userId);

    const { data: history, error: hError } = await supabase
      .from("content_history")
      .select("*")
      .eq("id", data.historyId)
      .single();

    if (hError || !history) throw new Error("Registro de histórico não encontrado.");

    const entityType = history.entity_type;
    const entityId = history.entity_id;
    const snapshot = history.snapshot as any;

    if (!snapshot) throw new Error("Snapshot inválido para restauração.");

    // Filter out metadata fields manually to be safe with TypeScript
    const updates: Record<string, any> = {};
    Object.keys(snapshot).forEach(key => {
      if (!['id', 'created_at', 'updated_at'].includes(key)) {
        updates[key] = snapshot[key];
      }
    });


    const table = entityType === 'lesson' ? 'lessons' : 'modules';
    
    const { data: updated, error: uError } = await (supabase.from(table as any) as any)
      .update(updates)
      .eq("id", entityId)
      .select()
      .single();


    if (uError) throw uError;

    await supabase.from("content_history").insert({
      entity_type: entityType,
      entity_id: entityId,
      user_id: userId,
      change_type: "restore",
      snapshot: snapshot,
      summary: `Restaurou versão de ${formatDate(history.created_at)}`
    });

    return updated;
  });

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export const createLessonSituation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    lesson_id: z.string().uuid(),
    situation: z.object({
      title: z.string(),
      scenario: z.string(),
      elements: z.array(z.any()),
      explanation: z.string().optional(),
      order_index: z.number().optional()
    })
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: created, error } = await sb
      .from("lesson_situations")
      .insert({
        ...data.situation,
        lesson_id: data.lesson_id
      } as any)
      .select()
      .single();

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_situation",
      entity_id: created.id,
      user_id: userId,
      change_type: "create",
      snapshot: created as any,
      summary: `Adicionou situação prática à aula ${data.lesson_id}`
    });

    return created;
  });

export const updateLessonSituation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: lessonSituationUpdateSchema,
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: current } = await sb
      .from("lesson_situations")
      .select("*")
      .eq("id", data.id)
      .single();

    const safeUpdates = {
      ...pickDefined(data.updates),
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error } = await sb
      .from("lesson_situations")
      .update(safeUpdates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_situation",
      entity_id: data.id,
      user_id: userId,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualizou situação prática"
    });

    return updated;
  });

export const deleteLessonSituation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: current } = await sb
      .from("lesson_situations")
      .select("*")
      .eq("id", data.id)
      .single();

    const { error } = await sb
      .from("lesson_situations")
      .delete()
      .eq("id", data.id);

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_situation",
      entity_id: data.id,
      user_id: userId,
      change_type: "delete",
      snapshot: current as any,
      summary: "Removeu situação prática"
    });

    return { success: true };
  });

export const createLessonIllustration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    lesson_id: z.string().uuid(),
    illustration: z.object({
      title: z.string(),
      description: z.string().optional(),
      image_url: z.string(),
      order_index: z.number().optional()
    })
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: created, error } = await sb
      .from("lesson_illustrations")
      .insert({
        ...data.illustration,
        lesson_id: data.lesson_id
      } as any)
      .select()
      .single();

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_illustration",
      entity_id: created.id,
      user_id: userId,
      change_type: "create",
      snapshot: created as any,
      summary: `Adicionou ilustração à aula ${data.lesson_id}`
    });

    return created;
  });

export const updateLessonIllustration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: lessonIllustrationUpdateSchema,
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: current } = await sb
      .from("lesson_illustrations")
      .select("*")
      .eq("id", data.id)
      .single();

    const safeUpdates = {
      ...pickDefined(data.updates),
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error } = await sb
      .from("lesson_illustrations")
      .update(safeUpdates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_illustration",
      entity_id: data.id,
      user_id: userId,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualizou ilustração"
    });

    return updated;
  });

export const deleteLessonIllustration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: current } = await sb
      .from("lesson_illustrations")
      .select("*")
      .eq("id", data.id)
      .single();

    const { error } = await sb
      .from("lesson_illustrations")
      .delete()
      .eq("id", data.id);

    if (error) throw error;

    await sb.from("content_history").insert({
      entity_type: "lesson_illustration",
      entity_id: data.id,
      user_id: userId,
      change_type: "delete",
      snapshot: current as any,
      summary: "Removeu ilustração"
    });

    return { success: true };
  });

export const createLessonSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    lesson_id: z.string().uuid(),
    section: z.object({
      type: z.string(),
      title: z.string().optional(),
      description: z.string().optional(),
      order_index: z.number().optional(),
      is_active: z.boolean().optional(),
      is_required: z.boolean().optional()
    })
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: created, error } = await sb
      .from("lesson_sections")
      .insert({ ...data.section, lesson_id: data.lesson_id } as any)
      .select()
      .single();

    if (error) throw error;
    return created;
  });

export const updateLessonSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: lessonSectionUpdateSchema
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const safeUpdates = {
      ...pickDefined(data.updates),
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error } = await sb
      .from("lesson_sections")
      .update(safeUpdates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;
    return updated;
  });

export const deleteLessonSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { error } = await sb
      .from("lesson_sections")
      .delete()
      .eq("id", data.id);

    if (error) throw error;
    return { success: true };
  });

export const duplicateModuleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    newTitle: z.string()
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: newId, error } = await (sb as any).rpc("duplicate_module", {
      _module_id: data.id,
      _new_title: data.newTitle,
      _user_id: userId
    });

    if (error) throw error;
    return { id: newId };
  });

export const createLessonSubtopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    section_id: z.string().uuid(),
    subtopic: z.object({
      title: z.string(),
      slug: z.string(),
      description: z.string().optional(),
      content_md: z.string().optional(),
      image_url: z.string().optional(),
      order_index: z.number().optional(),
      status: z.string().optional()
    })
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const { data: created, error } = await sb
      .from("lesson_subtopics")
      .insert({ ...data.subtopic, section_id: data.section_id } as any)
      .select()
      .single();

    if (error) throw error;
    return created;
  });

export const updateLessonSubtopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: lessonSubtopicUpdateSchema
  }).parse(data))
  .handler(async ({ data, context }) => {
    const { supabase: sb, userId } = context;
    await ensureSuperAdmin(sb, userId);

    const safeUpdates = {
      ...pickDefined(data.updates),
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error } = await sb
      .from("lesson_subtopics")
      .update(safeUpdates as any)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;
    return updated;
  });



