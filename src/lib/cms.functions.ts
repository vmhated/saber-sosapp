import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

async function ensureSuperAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  
  const { data: roles } = await supabase
    .from("platform_user_roles")
    .select("role")
    .eq("user_id", user.id);
  
  const isSuper = roles?.some(r => r.role === "super_admin");
  if (!isSuper) throw new Error("Forbidden: Super Admin only");
  
  return user;
}

export const getYoutubeMetadata = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string().url() }).parse(data))
  .handler(async ({ data }) => {
    const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = data.url.match(regExp);
    const videoId = (match && match[2].length === 11) ? match[2] : null;

    if (!videoId) {
      throw new Error("Invalid YouTube URL");
    }

    return {
      videoId,
      title: "Vídeo do YouTube",
      thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      duration_seconds: 600,
      status: "valid"
    };
  });

export const updateModule = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: z.any(),
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data }) => {
    const user = await ensureSuperAdmin();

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
      user_id: user.id,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualização de módulo"
    });

    return updated;
  });

export const updateLesson = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: z.any(),
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data }) => {
    const user = await ensureSuperAdmin();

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
      user_id: user.id,
      change_type: "update",
      snapshot: current as any,
      summary: data.summary || "Atualização de aula"
    });

    return updated;
  });

export const createLesson = createServerFn({ method: "POST" })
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
  .handler(async ({ data }) => {
    const user = await ensureSuperAdmin();

    const { data: created, error } = await supabase
      .from("lessons")
      .insert({
        ...data.lesson,
        module_id: data.module_id,
        created_by: user.id
      } as any)
      .select()
      .single();

    if (error) throw error;

    await supabase.from("content_history").insert({
      entity_type: "lesson",
      entity_id: created.id,
      user_id: user.id,
      change_type: "create",
      snapshot: created as any,
      summary: "Criação de aula"
    });

    return created;
  });
