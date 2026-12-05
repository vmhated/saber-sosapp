import { describe, expect, it } from "vitest";
import { getLessonRequiredSteps, isRetiredLessonStep } from "./lesson-steps";

describe("lesson steps", () => {
  it("keeps every lesson limited to video and activity", () => {
    expect(getLessonRequiredSteps()).toEqual(["video", "interaction"]);
  });

  it("identifies all three retired steps", () => {
    expect(isRetiredLessonStep("situations")).toBe(true);
    expect(isRetiredLessonStep("content")).toBe(true);
    expect(isRetiredLessonStep("pdf")).toBe(true);
  });

  it("does not mark active or completion steps as retired", () => {
    expect(isRetiredLessonStep("video")).toBe(false);
    expect(isRetiredLessonStep("interaction")).toBe(false);
    expect(isRetiredLessonStep("complete")).toBe(false);
  });
});
