import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { LessonCompleteBurst } from "./LessonCompleteBurst";

describe("LessonCompleteBurst", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the lesson XP and finishes after 1.2 s", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<LessonCompleteBurst xp={50} onDone={onDone} />);
    expect(screen.getByRole("status").textContent).toContain("Aula concluída");
    expect(screen.getByText("+50 XP")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1199);
    });
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDone).toHaveBeenCalledOnce();
  });
});
