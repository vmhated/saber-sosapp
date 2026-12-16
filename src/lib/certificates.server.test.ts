import { describe, expect, it } from "vitest";
import { currentStudentPhoto } from "./certificates.server";

type Reply = { data: object | null; error: Error | null };

function fakeDb(tables: Record<string, Reply>) {
  const asked: string[] = [];
  const db = {
    from: (table: string) => ({
      select: () => ({
        eq: (column: string, value: string) => {
          asked.push(`${table}.${column}=${value}`);
          return { maybeSingle: async () => tables[table] };
        },
      }),
    }),
  };
  return { db: db as any, asked };
}

describe("currentStudentPhoto", () => {
  it("reads the profile of the student who owns the certificate", async () => {
    const { db, asked } = fakeDb({
      certificates: { data: { user_id: "aluno-1" }, error: null },
      profiles: { data: { avatar_url: "https://x/nova.webp" }, error: null },
    });
    expect(await currentStudentPhoto(db, "cert-1")).toBe("https://x/nova.webp");
    expect(asked).toEqual(["certificates.id=cert-1", "profiles.id=aluno-1"]);
  });

  it("has no photo when the profile has none", async () => {
    const { db } = fakeDb({
      certificates: { data: { user_id: "aluno-1" }, error: null },
      profiles: { data: { avatar_url: null }, error: null },
    });
    expect(await currentStudentPhoto(db, "cert-1")).toBeNull();
  });

  it("reports a failed read instead of hiding it", async () => {
    const { db } = fakeDb({ certificates: { data: null, error: new Error("sem acesso") } });
    await expect(currentStudentPhoto(db, "cert-1")).rejects.toThrow("sem acesso");
  });
});
