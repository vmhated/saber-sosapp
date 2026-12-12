import { describe, expect, it } from "vitest";
import { lessonStatuses } from "./lesson-status";

const lessons = ["a", "b", "c", "d"].map((id) => ({ id }));

describe("lessonStatuses", () => {
  it("opens only the first lesson for someone starting", () => {
    expect(lessonStatuses(lessons, new Set())).toEqual(["next", "locked", "locked", "locked"]);
  });

  it("marks done, next and locked lessons in order", () => {
    expect(lessonStatuses(lessons, new Set(["a"]))).toEqual(["done", "next", "locked", "locked"]);
  });

  it("keeps lessons open when an earlier one was added after the student advanced", () => {
    expect(lessonStatuses(lessons, new Set(["b", "c"]))).toEqual([
      "next",
      "done",
      "done",
      "locked",
    ]);
  });

  it("has no next lesson once everything is done", () => {
    expect(lessonStatuses(lessons, new Set(["a", "b", "c", "d"]))).toEqual([
      "done",
      "done",
      "done",
      "done",
    ]);
  });
});
