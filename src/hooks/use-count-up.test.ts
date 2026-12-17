import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCountUp } from "./use-count-up";

describe("useCountUp", () => {
  afterEach(() => vi.useRealTimers());

  it("counts up to the target and lands exactly on it", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCountUp(300, 1000));
    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(300);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(result.current).toBe(300);
  });
});
