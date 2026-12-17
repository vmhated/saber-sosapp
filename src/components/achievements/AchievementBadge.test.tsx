import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ACHIEVEMENT_KEYS } from "@/lib/gamification";
import { AchievementBadge } from "./AchievementBadge";

describe("AchievementBadge", () => {
  it("draws one badge per achievement, dashed when locked", () => {
    for (const key of ACHIEVEMENT_KEYS) {
      const { container, unmount } = render(
        <AchievementBadge achievementKey={key} unlocked={false} />,
      );
      const svg = container.querySelector(`svg[data-badge="${key}"]`)!;
      expect(svg.getAttribute("data-state")).toBe("locked");
      expect(svg.querySelector("[stroke-dasharray]")).not.toBeNull();
      unmount();
    }
  });

  it("is filled when unlocked", () => {
    const { container } = render(<AchievementBadge achievementKey="final_master" unlocked />);
    expect(container.querySelector("svg")!.getAttribute("data-state")).toBe("unlocked");
    expect(container.querySelector("[stroke-dasharray]")).toBeNull();
  });

  it("gives every achievement its own glyph", () => {
    const glyphs = new Set(
      ACHIEVEMENT_KEYS.map((key) => {
        const { container, unmount } = render(<AchievementBadge achievementKey={key} unlocked />);
        const html = container.querySelector("[data-glyph]")!.innerHTML;
        unmount();
        return html;
      }),
    );
    expect(glyphs.size).toBe(ACHIEVEMENT_KEYS.length);
  });
});
