import { createServerFn } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

// This file is a thin wrapper. Runtime logic is in .server.ts or inside the handler.
// Actually, since I need to use the supabase client and it's already configured with RLS,
// I can do most things directly in the handler.

/**
 * Middleware to ensure the user is a super_admin.
 * In a real scenario, this would be a TanStack Middleware, but for simplicity
 * we check the role inside each function using context or direct check.
 */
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
    // Basic YouTube ID extraction
    const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = data.url.match(regExp);
    const videoId = (match && match[2].length === 11) ? match[2] : null;

    if (!videoId) {
      throw new Error("Invalid YouTube URL");
    }

    // In a real app, we'd call the YouTube API here. 
    // For now, we return mock metadata or just the ID.
    return {
      videoId,
      title: "Vídeo do YouTube",
      thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      duration_seconds: 600, // Mock 10 mins
      status: "valid"
    };
  });

export const updateModule = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: z.record(z.any()),
    summary: z.string().optional()
  }).parse(data))
  .handler(async ({ data }) => {
    const user = await ensureSuperAdmin();

    // 1. Get current snapshot for history
    const { data: current } = await supabase
      .from("modules")
      .select("*")
      .eq("id", data.id)
      .single();

    // 2. Perform update
    const { data: updated, error } = await supabase
      .from("modules")
      .update(data.updates)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;

    // 3. Record history
    await supabase.from("content_history").insert({
      entity_type: "module",
      entity_id: data.id,
      user_id: user.id,
      change_type: "update",
      snapshot: current,
      summary: data.summary || "Atualização de módulo"
    });

    return updated;
  });

export const updateLesson = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    id: z.string().uuid(),
    updates: z.record(z.any()),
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
      .update(data.updates)
      .eq("id", data.id)
      .select()
      .single();

    if (error) throw error;

    await supabase.from("content_history").insert({
      entity_type: "lesson",
      entity_id: data.id,
      user_id: user.id,
      change_type: "update",
      snapshot: current,
      summary: data.summary || "Atualização de aula"
    });

    return updated;
  });

export const createLesson = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({
    module_id: z.string().uuid(),
    lesson: z.record(z.any())
  }).parse(data))
  .handler(async ({ data }) => {
    const user = await ensureSuperAdmin();

    const { data: created, error } = await supabase
      .from("lessons")
      .insert({
        ...data.lesson,
        module_id: data.module_id,
        created_by: user.id
      })
      .select()
      .single();

    if (error) throw error;

    await supabase.from("content_history").insert({
      entity_type: "lesson",
      entity_id: created.id,
      user_id: user.id,
      change_type: "create",
      snapshot: created,
      summary: "Criação de aula"
    });

    return created;
  });
