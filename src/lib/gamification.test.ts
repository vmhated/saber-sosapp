import { describe, expect, it } from "vitest";
import { evaluateAchievements, levelFromXp, xpBreakdown, xpInputFromStates } from "./gamification";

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
      longestStreak: 3,
    });
    expect(Object.values(a).every((x) => x.unlocked)).toBe(true);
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
