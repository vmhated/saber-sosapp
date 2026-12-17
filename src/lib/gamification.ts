/**
 * Gamification rules (XP, levels and achievements).
 *
 * Everything here is derived from the student's real progress, so the profile and the
 * dashboard always agree and nothing depends on counters stored in the database.
 */

export const XP_RULES = {
  lesson: 50,
  quizPassed: 100,
  moduleCompleted: 200,
} as const;

/** Minimum XP for each level: index 0 is level 1. */
export const LEVEL_THRESHOLDS = [0, 200, 500, 900, 1400, 2000, 2800, 3800, 5000] as const;

const LEVEL_TITLES = [
  "Aprendiz de Socorrista",
  "Estudante de Socorro",
  "Atendente de Emergência",
  "Socorrista",
  "Socorrista Intermediário",
  "Socorrista Avançado",
  "Socorrista Sênior",
  "Especialista em APH",
  "Especialista em APH",
] as const;

export interface XpInput {
  lessonsCompleted: number;
  quizzesPassed: number;
  modulesCompleted: number;
}

/** The slice of a learning-path module state that the XP rules need. */
export interface ModuleProgressLike {
  lessons: readonly unknown[];
  completedCount: number;
  passed: boolean;
}

export function xpInputFromStates(states: readonly ModuleProgressLike[]): XpInput {
  return {
    lessonsCompleted: states.reduce((sum, s) => sum + s.completedCount, 0),
    quizzesPassed: states.filter((s) => s.passed).length,
    modulesCompleted: states.filter(
      (s) => s.passed && s.lessons.length > 0 && s.completedCount >= s.lessons.length,
    ).length,
  };
}

export function xpBreakdown(input: XpInput) {
  const lessons = input.lessonsCompleted * XP_RULES.lesson;
  const quizzes = input.quizzesPassed * XP_RULES.quizPassed;
  const modules = input.modulesCompleted * XP_RULES.moduleCompleted;
  return { lessons, quizzes, modules, total: lessons + quizzes + modules };
}

/** Minimum XP of a level (1-based), clamped to the levels that exist. */
export function xpForLevel(level: number): number {
  const index = Math.min(Math.max(Math.floor(level) - 1, 0), LEVEL_THRESHOLDS.length - 1);
  return LEVEL_THRESHOLDS[index];
}

export interface LevelInfo {
  level: number;
  title: string;
  currentThreshold: number;
  /** null at the last level. */
  nextThreshold: number | null;
  /** Progress inside the current level, 0–100. */
  progressPercent: number;
  xpToNext: number;
}

export function levelFromXp(xp: number): LevelInfo {
  let index = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) index = i;
  }
  const currentThreshold = LEVEL_THRESHOLDS[index];
  const nextThreshold = LEVEL_THRESHOLDS[index + 1] ?? null;
  if (nextThreshold === null) {
    return {
      level: index + 1,
      title: LEVEL_TITLES[index],
      currentThreshold,
      nextThreshold,
      progressPercent: 100,
      xpToNext: 0,
    };
  }
  const span = nextThreshold - currentThreshold;
  return {
    level: index + 1,
    title: LEVEL_TITLES[index],
    currentThreshold,
    nextThreshold,
    progressPercent: Math.min(100, Math.floor(((xp - currentThreshold) / span) * 100)),
    xpToNext: nextThreshold - xp,
  };
}

export type AchievementKey =
  | "first_lesson"
  | "first_module"
  | "first_try"
  | "high_score"
  | "perfect_score"
  | "certified_student"
  | "study_streak"
  | "week_streak"
  | "study_hours"
  | "halfway"
  | "final_master";

/** Every achievement, in the order `evaluateAchievements` lists them. */
export const ACHIEVEMENT_KEYS: readonly AchievementKey[] = [
  "first_lesson",
  "first_module",
  "first_try",
  "high_score",
  "perfect_score",
  "certified_student",
  "study_streak",
  "week_streak",
  "study_hours",
  "halfway",
  "final_master",
];

export interface AchievementStatus {
  key: AchievementKey;
  title: string;
  description: string;
  /** What is still missing, written for a locked achievement. */
  hint: string;
  unlocked: boolean;
  current: number;
  target: number;
  /** How to read current/target, e.g. "%" for a score. */
  unit: "count" | "percent" | "days" | "hours";
}

export interface AchievementInput {
  completedModules: number;
  totalModules: number;
  certificates: number;
  highScore: number;
  longestStreak: number;
  lessonsCompleted: number;
  /** Passed a final test on the first attempt. */
  firstTryPass: boolean;
  /** Study time recorded across all lessons. */
  studySeconds: number;
  /** Achievement keys recorded in the database. */
  unlockedKeys: ReadonlySet<string>;
}

export const STREAK_TARGET_DAYS = 3;
export const WEEK_STREAK_DAYS = 7;
export const HIGH_SCORE_TARGET = 90;
export const STUDY_HOURS_TARGET = 5;

export function evaluateAchievements(input: AchievementInput): AchievementStatus[] {
  const make = (
    key: AchievementKey,
    meta: Pick<AchievementStatus, "title" | "description" | "hint" | "unit">,
    current: number,
    target: number,
  ): AchievementStatus => ({
    key,
    ...meta,
    current: Math.min(current, target),
    target,
    unlocked: input.unlockedKeys.has(key) || (target > 0 && current >= target),
  });

  return [
    make(
      "first_lesson",
      {
        title: "Primeira aula",
        description: "Concluiu a primeira aula.",
        hint: "Conclua uma aula.",
        unit: "count",
      },
      input.lessonsCompleted,
      1,
    ),
    make(
      "first_module",
      {
        title: "Primeiro módulo",
        description: "Concluiu o primeiro módulo da formação.",
        hint: "Conclua as aulas e o simulado de um módulo.",
        unit: "count",
      },
      input.completedModules,
      1,
    ),
    make(
      "first_try",
      {
        title: "Aprovado de primeira",
        description: "Passou em um simulado na primeira tentativa.",
        hint: "Passe em um simulado na primeira tentativa.",
        unit: "count",
      },
      input.firstTryPass ? 1 : 0,
      1,
    ),
    make(
      "high_score",
      {
        title: "Excelência no simulado",
        description: `Tirou ${HIGH_SCORE_TARGET}% ou mais em um simulado final.`,
        hint: `Tire ${HIGH_SCORE_TARGET}% ou mais em um simulado final.`,
        unit: "percent",
      },
      input.highScore,
      HIGH_SCORE_TARGET,
    ),
    make(
      "perfect_score",
      {
        title: "Nota máxima",
        description: "Tirou 100% em um simulado final.",
        hint: "Tire 100% em um simulado final.",
        unit: "percent",
      },
      input.highScore,
      100,
    ),
    make(
      "certified_student",
      {
        title: "Aluno certificado",
        description: "Recebeu o primeiro certificado.",
        hint: "Conclua um módulo para receber o certificado.",
        unit: "count",
      },
      input.certificates,
      1,
    ),
    make(
      "study_streak",
      {
        title: "Constância",
        description: `Estudou ${STREAK_TARGET_DAYS} dias seguidos.`,
        hint: `Estude ${STREAK_TARGET_DAYS} dias seguidos.`,
        unit: "days",
      },
      input.longestStreak,
      STREAK_TARGET_DAYS,
    ),
    make(
      "week_streak",
      {
        title: "Uma semana de estudo",
        description: `Estudou ${WEEK_STREAK_DAYS} dias seguidos.`,
        hint: `Estude ${WEEK_STREAK_DAYS} dias seguidos.`,
        unit: "days",
      },
      input.longestStreak,
      WEEK_STREAK_DAYS,
    ),
    make(
      "study_hours",
      {
        title: "Cinco horas de estudo",
        description: `Registrou ${STUDY_HOURS_TARGET} horas de estudo.`,
        hint: `Registre ${STUDY_HOURS_TARGET} horas de estudo.`,
        unit: "hours",
      },
      Math.floor(input.studySeconds / 3600),
      STUDY_HOURS_TARGET,
    ),
    make(
      "halfway",
      {
        title: "Meio caminho",
        description: "Concluiu metade dos módulos da formação.",
        hint: "Conclua metade dos módulos da formação.",
        unit: "count",
      },
      input.completedModules,
      Math.ceil(input.totalModules / 2),
    ),
    make(
      "final_master",
      {
        title: "Formação integral",
        description: "Concluiu todos os módulos da formação.",
        hint: "Conclua todos os módulos da formação.",
        unit: "count",
      },
      input.completedModules,
      input.totalModules,
    ),
  ];
}

/** What a tester chose to see on their own profile instead of their real progress. */
export interface TesterOverrides {
  xp: number;
  achievementKeys: AchievementKey[];
}

/** The saved overrides, only while the person still has the tester role. */
export function activeTesterOverrides(
  roles: readonly string[],
  row: { xp: number; achievement_keys: string[] } | null | undefined,
): TesterOverrides | null {
  if (!row || !roles.includes("tester")) return null;
  return {
    xp: row.xp,
    achievementKeys: ACHIEVEMENT_KEYS.filter((key) => row.achievement_keys.includes(key)),
  };
}

export function applyTesterOverrides<
  T extends { xp: { total: number }; level: LevelInfo; achievements: AchievementStatus[] },
>(base: T, overrides: TesterOverrides | null): T & { overridden: boolean } {
  if (!overrides) return { ...base, overridden: false };
  const unlocked = new Set<string>(overrides.achievementKeys);
  return {
    ...base,
    xp: { ...base.xp, total: overrides.xp },
    level: levelFromXp(overrides.xp),
    achievements: base.achievements.map((a) => ({ ...a, unlocked: unlocked.has(a.key) })),
    overridden: true,
  };
}
