import { beforeEach, describe, expect, it } from "vitest";
import { diffCelebrations, loadSeen, saveSeen } from "./celebrations";

describe("diffCelebrations", () => {
  it("marks everything as seen on the first visit, silently", () => {
    expect(diffCelebrations(null, { unlockedKeys: ["first_lesson"], level: 3 })).toEqual({
      events: [],
      next: { keys: ["first_lesson"], level: 3 },
    });
  });

  it("celebrates new achievements in ACHIEVEMENT_KEYS order, then a level up", () => {
    const r = diffCelebrations(
      { keys: [], level: 1 },
      { unlockedKeys: ["high_score", "first_lesson"], level: 2 },
    );
    expect(r.events).toEqual([
      { kind: "achievement", key: "first_lesson" },
      { kind: "achievement", key: "high_score" },
      { kind: "level", level: 2 },
    ]);
    expect(r.next).toEqual({ keys: ["first_lesson", "high_score"], level: 2 });
  });

  it("forgets lost achievements so they celebrate again, and never celebrates a lower level", () => {
    const lost = diffCelebrations({ keys: ["halfway"], level: 4 }, { unlockedKeys: [], level: 2 });
    expect(lost).toEqual({ events: [], next: { keys: [], level: 2 } });
    expect(diffCelebrations(lost.next, { unlockedKeys: ["halfway"], level: 2 }).events).toEqual([
      { kind: "achievement", key: "halfway" },
    ]);
  });
});

describe("seen storage", () => {
  beforeEach(() => localStorage.clear());

  it("treats unreadable storage as a first visit", () => {
    localStorage.setItem("sos-celebrations:u1", "{nope");
    expect(loadSeen("u1")).toBeNull();
    localStorage.setItem("sos-celebrations:u1", JSON.stringify({ keys: "x", level: 1 }));
    expect(loadSeen("u1")).toBeNull();
    saveSeen("u1", { keys: ["first_lesson"], level: 1 });
    expect(loadSeen("u1")).toEqual({ keys: ["first_lesson"], level: 1 });
    expect(loadSeen("u2")).toBeNull();
  });
});
