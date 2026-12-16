import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The photo in the student's profile today. The certificate only stores the one from the day it was
 * issued. Returns null when there is none or it cannot be read, so the caller keeps the stored one.
 */
export async function currentStudentPhoto(
  db: SupabaseClient<any>,
  certificateId: string,
): Promise<string | null> {
  const certificate = await db
    .from("certificates")
    .select("user_id")
    .eq("id", certificateId)
    .maybeSingle();
  if (certificate.error) throw certificate.error;
  if (!certificate.data) return null;

  const profile = await db
    .from("profiles")
    .select("avatar_url")
    .eq("id", certificate.data.user_id)
    .maybeSingle();
  if (profile.error) throw profile.error;
  return profile.data?.avatar_url || null;
}
