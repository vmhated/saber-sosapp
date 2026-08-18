export type ContentStatus = "draft" | "in_review" | "approved" | "published" | "rejected";
export type EmergencyLevel = "critical" | "emergency" | "attention" | "basic";
export type LessonKind = "text" | "video" | "pdf";
export type PlatformRole = "student" | "editor" | "moderator" | "super_admin";

export type EmergencyService = {
  id: string;
  name: string;
  type: "hospital" | "upa" | "health_center" | "other";
  address: string;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  reference_city: string | null;
  verified: boolean;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

export const PASS_SCORE = 85;

export interface Module {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  icon: string | null;
  order_index: number;
  status: ContentStatus;
  estimated_minutes: number;
  objectives: string[];
  level: string;
  category: string | null;
  cover_url: string | null;
  intro_text: string | null;
  additional_info: string | null;
  prerequisites: string[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
  tags?: string[];
}

export interface Lesson {
  id: string;
  module_id: string;
  slug: string;
  title: string;
  description: string | null;
  objective: string | null;
  kind: LessonKind;
  content_md: string | null;
  video_url: string | null;
  video_duration_seconds: number | null;
  pdf_url: string | null;
  cover_url: string | null;
  materials: unknown;
  order_index: number;
  status: ContentStatus;
  objectives: string[];
  is_required: boolean;
  availability: string;
  required_steps: string[];
  pdf_pages: number | null;
  pdf_download_allowed?: boolean;
  pdf_last_page_min_seconds?: number;
  tags?: string[];
}

export interface LessonSection {
  id: string;
  lesson_id: string;
  type: string;
  title: string | null;
  description: string | null;
  order_index: number;
  is_active: boolean;
  is_required: boolean;
  created_at: string;
  updated_at: string;
}

export interface LessonSubtopic {
  id: string;
  section_id: string;
  title: string;
  slug: string;
  description: string | null;
  content_md: string | null;
  image_url: string | null;
  order_index: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LessonIllustration {
  id: string;
  lesson_id: string;
  title: string;
  description: string | null;
  image_url: string;
  caption?: string | null;
  explanations?: { id?: string; title: string; description: string }[];
  key_point?: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface LessonSituation {
  id: string;
  lesson_id: string;
  title: string;
  scenario: string;
  image_url: string | null;
  caption?: string | null;
  explanations?: { id?: string; title: string; description: string }[];
  key_point?: string | null;
  elements?: { id: string; name: string; x: number; y: number; info: string }[];
  explanation: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface LessonActivity {
  id: string;
  lesson_id: string;
  prompt: string;
  context: string | null;
  options: string[];
  correct_index: number;
  explanation: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface ModuleReview {
  id: string;
  module_id: string;
  summary: string | null;
  key_concepts: string[];
  key_points: string[];
  common_mistakes: string[];
  algorithm: { title: string; step: number; description: string }[];
  created_at: string;
  updated_at: string;
}

export interface ContentReference {
  id: string;
  entity: string;
  entity_id: string;
  source: string | null;
  title: string;
  organization: string | null;
  year: number | null;
  url: string | null;
  last_reviewed_at: string | null;
  reviewed_by: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface LessonStepProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  module_id: string;
  step: string;
  seconds_spent: number;
  pages_read: number;
  total_pages: number | null;
  payload: Record<string, any>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LessonProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  module_id: string;
  seconds_spent: number;
  video_position_seconds: number;
  reached_end: boolean;
  completed_at: string | null;
}

export interface Question {
  id: string;
  module_id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
  category: string | null;
  active: boolean;
  context: string | null;
  difficulty: string;
  reference: string | null;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  module_id: string;
  attempt_number: number;
  score: number;
  correct_count: number;
  total_count: number;
  passed: boolean;
  answers: { question_id: string; prompt: string; options: string[]; chosen: number; correct_index: number; explanation: string | null }[];
  created_at: string;
}

export interface QuickReference {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: EmergencyLevel;
  summary: string;
  steps: string[];
  warnings: string[];
  status: ContentStatus;
}

export interface Tip {
  id: string;
  title: string;
  body: string;
  category: string | null;
  tags: string[];
  active: boolean;
}

export interface Achievement {
  id: string;
  user_id: string;
  achievement_key: string;
  title: string;
  description: string | null;
  icon: string | null;
  unlocked_at: string;
}

export interface Certificate {
  id: string;
  user_id: string;
  module_id: string | null;
  kind: "module" | "final" | string;
  score: number;
  hours: number;
  study_time_seconds?: number | null;
  completion_percentage?: number | null;
  user_name_snapshot?: string | null;
  module_name_snapshot?: string | null;
  user_photo_snapshot?: string | null;
  status: "active" | "revoked" | "demo";
  revoked_at?: string | null;
  revocation_reason?: string | null;
  issued_at: string;
  code: string;
}

export interface AdminInvite {
  id: string;
  email: string;
  full_name: string;
  role: PlatformRole;
  invited_by: string;
  token: string;
  status: "pending" | "accepted" | "expired";
  created_at: string;
  expires_at: string;
}

export const LEVEL_META: Record<EmergencyLevel, { label: string; dot: string; chip: string; icon: string }> = {
  critical: { label: "Emergência crítica", dot: "bg-destructive", chip: "bg-destructive/10 text-destructive border-destructive/25", icon: "🔴" },
  emergency: { label: "Emergência", dot: "bg-warning", chip: "bg-warning/15 text-warning-foreground border-warning/30", icon: "🟠" },
  attention: { label: "Atenção", dot: "bg-info", chip: "bg-info/10 text-info border-info/25", icon: "🟡" },
  basic: { label: "Cuidados básicos", dot: "bg-success", chip: "bg-success/10 text-success border-success/25", icon: "🟢" },
};

export const STATUS_META: Record<ContentStatus, { label: string; chip: string }> = {
  draft: { label: "Rascunho", chip: "bg-muted text-muted-foreground border-border" },
  in_review: { label: "Em revisão", chip: "bg-warning/15 text-warning-foreground border-warning/30" },
  approved: { label: "Aprovado", chip: "bg-info/10 text-info border-info/25" },
  published: { label: "Publicado", chip: "bg-success/10 text-success border-success/25" },
  rejected: { label: "Rejeitado", chip: "bg-destructive/10 text-destructive border-destructive/25" },
};

export const ROLE_LABEL: Record<PlatformRole, string> = {
  student: "Aluno",
  editor: "Editor",
  moderator: "Moderador",
  super_admin: "Super Admin",
};

export function formatDuration(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}min`;
  return `${m}min`;
}

export function formatHours(totalSeconds: number) {
  return (totalSeconds / 3600).toFixed(1).replace(".", ",");
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

/** Deterministic tip of the day: same tip for everyone during a day, rotating through the bank. */
export function pickTipOfTheDay<T>(tips: T[], date = new Date()): T | null {
  if (!tips.length) return null;
  const dayNumber = Math.floor(date.getTime() / 86_400_000);
  return tips[dayNumber % tips.length];
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
