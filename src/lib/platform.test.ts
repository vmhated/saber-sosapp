import { describe, expect, it } from "vitest";
import { primaryRole, ROLE_LABEL } from "./platform";

describe("primaryRole", () => {
  it("follows the role priority and knows the tester role", () => {
    expect(primaryRole(["tester"])).toBe("tester");
    expect(primaryRole(["tester", "editor"])).toBe("editor");
    expect(primaryRole(["student", "super_admin"])).toBe("super_admin");
    expect(primaryRole([])).toBe("student");
  });

  it("labels the tester role", () => {
    expect(ROLE_LABEL.tester).toBe("Testador");
  });
});
