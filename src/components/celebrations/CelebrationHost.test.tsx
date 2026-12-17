import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { evaluateAchievements, levelFromXp } from "@/lib/gamification";

const state = { ready: false, xp: 0, lessons: 0 };

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/use-gamification", () => ({
  useGamification: () => ({
    ready: state.ready,
    level: levelFromXp(state.xp),
    achievements: evaluateAchievements({
      completedModules: 0,
      totalModules: 4,
      certificates: 0,
      highScore: 0,
      longestStreak: 0,
      lessonsCompleted: state.lessons,
      firstTryPass: false,
      studySeconds: 0,
      unlockedKeys: new Set<string>(),
    }),
  }),
}));

import { CelebrationHost } from "./CelebrationHost";

describe("CelebrationHost", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.assign(state, { ready: false, xp: 0, lessons: 0 });
  });

  it("records nothing until the numbers have loaded, then starts silently", () => {
    state.lessons = 1;
    const { rerender } = render(<CelebrationHost />);
    expect(localStorage.getItem("sos-celebrations:u1")).toBeNull();

    state.ready = true;
    rerender(<CelebrationHost />);
    expect(JSON.parse(localStorage.getItem("sos-celebrations:u1")!)).toEqual({
      keys: ["first_lesson"],
      level: 1,
    });
    expect(screen.queryByText("Conquista desbloqueada")).toBeNull();
  });

  it("celebrates what is unlocked after the first visit", () => {
    localStorage.setItem("sos-celebrations:u1", JSON.stringify({ keys: [], level: 1 }));
    state.ready = true;
    state.lessons = 1;
    state.xp = 200;
    render(<CelebrationHost />);
    expect(screen.getByText("Primeira aula")).toBeTruthy();
  });
});
