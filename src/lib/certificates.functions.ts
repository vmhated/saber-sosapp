import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface ModuleCompletionDetails {
  module_id: string;
  total_lessons: number;
  completed_lessons: number;
  completion_percentage: number;
  is_all_lessons_completed: boolean;
  total_videos: number;
  completed_videos: number;
  is_all_videos_completed: boolean;
  total_pdfs: number;
  completed_pdfs: number;
  is_all_pdfs_completed: boolean;
  has_quiz_attempt: boolean;
  is_quiz_passed: boolean;
  quiz_score: number;
  quiz_correct_count: number;
  quiz_total_count: number;
  quiz_attempt_id: string | null;
  quiz_completed_at: string | null;
  min_required_score: number;
  study_time_seconds: number;
}

export interface EligibilityResult {
  eligible: boolean;
  module_id: string;
  missing_requirements: string[];
  status_details: ModuleCompletionDetails;
}

export interface FinalEligibilityResult {
  eligible: boolean;
  total_required_modules: number;
  completed_modules: number;
  pending_modules: string[];
  total_study_time_seconds: number;
  overall_score_percentage: number;
}

export interface CertificateValidationResult {
  found: boolean;
  status: "ACTIVE" | "REVOKED" | "NOT_FOUND";
  id?: string;
  code?: string;
  kind?: "module" | "final";
  student_name?: string;
  student_photo?: string | null;
  module_name?: string;
  score?: number;
  hours?: number;
  study_time_seconds?: number;
  issued_at?: string;
  revoked_at?: string;
  revocation_reason?: string;
  message: string;
}

export const getModuleCompletionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; moduleId: string }) => z.object({ userId: z.string(), moduleId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const res = await (context.supabase as any).rpc("calculate_module_completion_status", {
      p_user_id: data.userId,
      p_module_id: data.moduleId,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data as ModuleCompletionDetails;
  });

export const getCertificateEligibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; moduleId: string }) => z.object({ userId: z.string(), moduleId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const res = await (context.supabase as any).rpc("check_certificate_eligibility", {
      p_user_id: data.userId,
      p_module_id: data.moduleId,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data as EligibilityResult;
  });

export const getFinalCertificateEligibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => z.object({ userId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const res = await (context.supabase as any).rpc("check_final_certificate_eligibility", {
      p_user_id: data.userId,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data as FinalEligibilityResult;
  });

export const requestIssueCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { moduleId: string }) => z.object({ moduleId: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const res = await (context.supabase as any).rpc("issue_module_certificate", {
      p_module_id: data.moduleId,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data as { success: boolean; already_issued: boolean; certificate: any };
  });

export const requestIssueFinalCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const res = await (context.supabase as any).rpc("issue_final_certificate");
    if (res.error) throw new Error(res.error.message);
    return res.data as { success: boolean; already_issued: boolean; certificate: any };
  });

export const validateCertificateCode = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => z.object({ code: z.string() }).parse(data))
  .handler(async ({ data }: { data: { code: string } }) => {
    const res = await (supabase as any).rpc("validate_certificate_code", {
      p_code: data.code,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data as CertificateValidationResult;
  });

export const revokeCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { certificateId: string; reason: string }) => z.object({ certificateId: z.string(), reason: z.string() }).parse(data))
  .handler(async ({ data, context }) => {
    const res = await (context.supabase as any).rpc("revoke_certificate", {
      p_certificate_id: data.certificateId,
      p_reason: data.reason,
    });
    if (res.error) throw new Error(res.error.message);
    return res.data;
  });
