import { describe, expect, it } from "vitest";
import { advanceWatch, parseWatchState, requiredWatchSeconds } from "./video-watch";

describe("advanceWatch", () => {
  it("adds the seconds that actually played", () => {
    expect(advanceWatch({ position: 10, watched: 10 }, 11, 1)).toEqual({
      position: 11,
      watched: 11,
    });
  });

  it("counts double-speed playback and throttled background ticks", () => {
    expect(advanceWatch({ position: 10, watched: 10 }, 12, 1).watched).toBe(12);
    expect(advanceWatch({ position: 10, watched: 10 }, 70, 60).watched).toBe(70);
  });

  it("moves the position without counting a skip", () => {
    expect(advanceWatch({ position: 10, watched: 10 }, 300, 1)).toEqual({
      position: 300,
      watched: 10,
    });
  });

  it("does not take time away when the student rewinds", () => {
    expect(advanceWatch({ position: 100, watched: 90 }, 20, 1)).toEqual({
      position: 20,
      watched: 90,
    });
  });
});

describe("requiredWatchSeconds", () => {
  it("follows the registered duration, like the server", () => {
    expect(requiredWatchSeconds(600, 900)).toBe(480);
    expect(requiredWatchSeconds(0, 900)).toBe(30);
    expect(requiredWatchSeconds(null, 0)).toBe(30);
  });

  it("never asks for more than 80% of the real video", () => {
    expect(requiredWatchSeconds(600, 300)).toBe(240);
    expect(requiredWatchSeconds(0, 20)).toBe(16);
  });
});

describe("parseWatchState", () => {
  it("reads a saved state", () => {
    expect(parseWatchState('{"position":42,"watched":30}')).toEqual({ position: 42, watched: 30 });
  });

  it("starts over when nothing usable was saved", () => {
    const empty = { position: 0, watched: 0 };
    expect(parseWatchState(null)).toEqual(empty);
    expect(parseWatchState("not json")).toEqual(empty);
    expect(parseWatchState("null")).toEqual(empty);
    expect(parseWatchState('{"position":"x","watched":-4}')).toEqual(empty);
  });
});
