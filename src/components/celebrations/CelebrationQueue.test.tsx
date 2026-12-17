import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { evaluateAchievements } from "@/lib/gamification";
import { CelebrationQueue } from "./CelebrationQueue";

const achievements = evaluateAchievements({
  completedModules: 0,
  totalModules: 4,
  certificates: 0,
  highScore: 0,
  longestStreak: 0,
  lessonsCompleted: 0,
  firstTryPass: false,
  studySeconds: 0,
  unlockedKeys: new Set<string>(),
});

describe("CelebrationQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows one card at a time and moves on after 5 seconds", () => {
    const onDone = vi.fn();
    render(
      <CelebrationQueue
        events={[
          { kind: "achievement", key: "first_lesson" },
          { kind: "level", level: 2 },
        ]}
        achievements={achievements}
        onDone={onDone}
      />,
    );
    expect(screen.getByText("Conquista desbloqueada")).toBeTruthy();
    expect(screen.getByText("Primeira aula")).toBeTruthy();
    expect(screen.queryByText("Nível 2")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Novo nível")).toBeTruthy();
    expect(screen.getByText("Nível 2")).toBeTruthy();
    expect(screen.getByText("Estudante de Socorro")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("closes a card with the Fechar button", () => {
    const onDone = vi.fn();
    render(
      <CelebrationQueue
        events={[{ kind: "achievement", key: "halfway" }]}
        achievements={achievements}
        onDone={onDone}
      />,
    );
    expect(screen.getByText("Meio caminho")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });
});
