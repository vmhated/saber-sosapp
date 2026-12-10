import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("utils", () => {
  describe("cn", () => {
    it("merges tailwind classes correctly", () => {
      expect(cn("p-4", "bg-red-500")).toBe("p-4 bg-red-500");
      expect(cn("p-4 p-8")).toBe("p-8"); // tailwind-merge in action
      expect(cn("flex items-center", { "bg-blue-500": true, hidden: false })).toBe(
        "flex items-center bg-blue-500",
      );
    });
  });
});
