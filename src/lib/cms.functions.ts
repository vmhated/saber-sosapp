import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ensureSuperAdmin } from "./cms.server";

export const getYoutubeMetadata = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string() }).parse(data))
  .handler(async ({ data }) => {
    // Regex robusta para capturar IDs de vídeo do YouTube em diversos formatos
    const regExp = /^.*(?:(?:youtu\.be\/|v\/|vi\/|u\/\w\/|embed\/|shorts\/)|(?:(?:watch)?\?v(?:i)?=|\&v(?:i)?=))([^#\&\?]*).*/;
    const match = data.url.match(regExp);
    const videoId = (match && match[1].length === 11) ? match[1] : null;

    if (!videoId) {
      throw new Error("Link do YouTube inválido ou não suportado.");
    }

    // Em um cenário real, poderíamos chamar a API do YouTube aqui para pegar título real
    // Por enquanto retornamos sucesso com metadados básicos
    return {
      videoId,
      title: "Vídeo do YouTube detectado",
      thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      status: "valid"
    };
  });

export const updateModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: z.any(),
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

    const { data: updated, error } = await supabase
      .from("modules")
      .update(data.updates as any)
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
    updates: z.any(),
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

    const { data: updated, error } = await supabase
      .from("lessons")
      .update(data.updates as any)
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
