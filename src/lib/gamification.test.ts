import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_KEYS,
  activeTesterOverrides,
  applyTesterOverrides,
  evaluateAchievements,
  levelFromXp,
  xpBreakdown,
  xpForLevel,
  xpInputFromStates,
} from "./gamification";

const mod = (lessons: number, completedCount: number, passed: boolean) => ({
  lessons: Array.from({ length: lessons }, (_, i) => ({ id: String(i) })),
  completedCount,
  passed,
});

describe("xpInputFromStates", () => {
  it("counts lessons, passed quizzes and fully completed modules", () => {
    const input = xpInputFromStates([mod(3, 3, true), mod(4, 4, false), mod(4, 1, true)]);
    expect(input).toEqual({ lessonsCompleted: 8, quizzesPassed: 2, modulesCompleted: 1 });
  });

  it("does not count a module without lessons as completed", () => {
    expect(xpInputFromStates([mod(0, 0, true)]).modulesCompleted).toBe(0);
  });
});

describe("xpBreakdown", () => {
  it("applies 50 per lesson, 100 per quiz and 200 per module", () => {
    expect(xpBreakdown({ lessonsCompleted: 15, quizzesPassed: 4, modulesCompleted: 4 })).toEqual({
      lessons: 750,
      quizzes: 400,
      modules: 800,
      total: 1950,
    });
  });
});

describe("levelFromXp", () => {
  it("starts at level 1", () => {
    const l = levelFromXp(0);
    expect(l.level).toBe(1);
    expect(l.nextThreshold).toBe(200);
    expect(l.progressPercent).toBe(0);
    expect(l.xpToNext).toBe(200);
  });

  it("measures progress inside the current level", () => {
    const l = levelFromXp(1950); // level 5 spans 1400..2000
    expect(l.level).toBe(5);
    expect(l.currentThreshold).toBe(1400);
    expect(l.nextThreshold).toBe(2000);
    expect(l.xpToNext).toBe(50);
    expect(l.progressPercent).toBe(91); // 550/600, floored so it never shows 100% early
  });

  it("reaches a level exactly at its threshold", () => {
    expect(levelFromXp(200).level).toBe(2);
  });

  it("caps at the last level", () => {
    const l = levelFromXp(99_999);
    expect(l.level).toBe(9);
    expect(l.nextThreshold).toBeNull();
    expect(l.progressPercent).toBe(100);
    expect(l.xpToNext).toBe(0);
  });
});

describe("evaluateAchievements", () => {
  const base = {
    completedModules: 0,
    totalModules: 4,
    certificates: 0,
    highScore: 0,
    longestStreak: 0,
    lessonsCompleted: 0,
    firstTryPass: false,
    studySeconds: 0,
    unlockedKeys: new Set<string>(),
  };
  const byKey = (input: typeof base) =>
    Object.fromEntries(evaluateAchievements(input).map((a) => [a.key, a]));

  it("keeps everything locked for a new student", () => {
    expect(evaluateAchievements(base).every((a) => !a.unlocked)).toBe(true);
  });

  it("unlocks from real progress", () => {
    const a = byKey({
      ...base,
      completedModules: 4,
      certificates: 5,
      highScore: 100,
      longestStreak: 7,
      lessonsCompleted: 12,
      firstTryPass: true,
      studySeconds: 5 * 3600,
    });
    expect(Object.values(a).every((x) => x.unlocked)).toBe(true);
  });

  it("lists the eleven achievements in order", () => {
    expect(evaluateAchievements(base).map((a) => a.key)).toEqual([...ACHIEVEMENT_KEYS]);
    expect(ACHIEVEMENT_KEYS).toHaveLength(11);
  });

  it("unlocks the new achievements from real data", () => {
    const all = byKey({
      ...base,
      lessonsCompleted: 1,
      firstTryPass: true,
      highScore: 100,
      longestStreak: 7,
      studySeconds: 5 * 3600,
      completedModules: 2,
      totalModules: 4,
    });
    for (const k of [
      "first_lesson",
      "first_try",
      "perfect_score",
      "week_streak",
      "study_hours",
      "halfway",
    ] as const)
      expect(all[k].unlocked).toBe(true);
  });

  it("halfway rounds up and never unlocks without modules", () => {
    expect(byKey({ ...base, completedModules: 1, totalModules: 3 }).halfway.unlocked).toBe(false);
    expect(byKey({ ...base, completedModules: 2, totalModules: 3 }).halfway.unlocked).toBe(true);
    expect(byKey({ ...base, totalModules: 0 }).halfway.unlocked).toBe(false);
  });

  it("counts study time in whole hours", () => {
    const s = byKey({ ...base, studySeconds: 3 * 3600 + 1800 }).study_hours;
    expect([s.current, s.target, s.unit, s.unlocked]).toEqual([3, 5, "hours", false]);
  });

  it("reports partial progress for locked achievements", () => {
    const a = byKey({ ...base, completedModules: 2, highScore: 70, longestStreak: 1 });
    expect(a.final_master).toMatchObject({ unlocked: false, current: 2, target: 4 });
    expect(a.high_score).toMatchObject({ unlocked: false, current: 70, target: 90 });
    expect(a.study_streak).toMatchObject({ unlocked: false, current: 1, target: 3 });
  });

  it("honours achievements stored in the database", () => {
    const a = byKey({ ...base, unlockedKeys: new Set(["study_streak"]) });
    expect(a.study_streak.unlocked).toBe(true);
  });

  it("never unlocks the full course when there are no modules", () => {
    expect(byKey({ ...base, totalModules: 0 }).final_master.unlocked).toBe(false);
  });
});

describe("xpForLevel", () => {
  it("uses the level's minimum XP and clamps out-of-range levels", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(5)).toBe(1400);
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(99)).toBe(5000);
  });
});

describe("activeTesterOverrides", () => {
  const row = { xp: 900, achievement_keys: ["high_score"] };

  it("ignores saved overrides of someone who is no longer a tester", () => {
    expect(activeTesterOverrides(["student"], row)).toBeNull();
    expect(activeTesterOverrides(["tester"], null)).toBeNull();
    expect(activeTesterOverrides(["tester"], row)).toEqual({
      xp: 900,
      achievementKeys: ["high_score"],
    });
  });

  it("drops unknown achievement keys", () => {
    expect(
      activeTesterOverrides(["tester"], { xp: 0, achievement_keys: ["x", "final_master"] })!
        .achievementKeys,
    ).toEqual(["final_master"]);
  });
});

describe("applyTesterOverrides", () => {
  const base = {
    xp: { lessons: 50, quizzes: 0, modules: 0, total: 50 },
    level: levelFromXp(50),
    achievements: evaluateAchievements({
      completedModules: 1,
      totalModules: 4,
      certificates: 0,
      highScore: 0,
      longestStreak: 0,
      lessonsCompleted: 0,
      firstTryPass: false,
      studySeconds: 0,
      unlockedKeys: new Set(),
    }),
  };

  it("replaces XP, level and exactly the unlocked achievements", () => {
    const out = applyTesterOverrides(base, { xp: 2000, achievementKeys: ["study_streak"] });
    expect(out.xp.total).toBe(2000);
    expect(out.level.level).toBe(6);
    expect(out.achievements.filter((a) => a.unlocked).map((a) => a.key)).toEqual([
      "study_streak",
    ]);
    expect(out.overridden).toBe(true);
  });

  it("keeps the real progress without overrides", () => {
    expect(applyTesterOverrides(base, null)).toEqual({ ...base, overridden: false });
  });
});
