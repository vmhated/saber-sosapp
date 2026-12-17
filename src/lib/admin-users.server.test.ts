import { describe, expect, it } from "vitest";
import { clearTesterData, leavesTesterRole } from "./admin-users.server";

describe("leavesTesterRole", () => {
  it("is true only when a tester gets another role", () => {
    expect(leavesTesterRole(["tester"], "student")).toBe(true);
    expect(leavesTesterRole(["tester"], "tester")).toBe(false);
    expect(leavesTesterRole(["student"], "editor")).toBe(false);
    expect(leavesTesterRole([], "student")).toBe(false);
  });
});

describe("clearTesterData", () => {
  it("deletes the person's demo certificates and test overrides, nothing else", async () => {
    const deletes: { table: string; filters: [string, unknown][] }[] = [];
    const db = {
      from(table: string) {
        const entry = { table, filters: [] as [string, unknown][] };
        const chain = {
          delete() {
            deletes.push(entry);
            return chain;
          },
          eq(column: string, value: unknown) {
            entry.filters.push([column, value]);
            return chain;
          },
          then(resolve: (v: { error: null }) => void) {
            resolve({ error: null });
          },
        };
        return chain;
      },
    };

    await clearTesterData(db as any, "user-1");

    expect(deletes).toEqual([
      {
        table: "certificates",
        filters: [
          ["user_id", "user-1"],
          ["status", "demo"],
        ],
      },
      { table: "tester_overrides", filters: [["user_id", "user-1"]] },
    ]);
  });
});
