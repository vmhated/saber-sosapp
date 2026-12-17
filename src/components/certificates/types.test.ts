import { describe, expect, it } from "vitest";
import type { Certificate } from "@/lib/platform";
import { certificateFromRow, isIssuedCertificate } from "./types";

const row: Certificate = {
  id: "1",
  user_id: "u",
  module_id: "m1",
  kind: "module",
  score: 100,
  hours: 1,
  study_time_seconds: 3600,
  status: "active",
  issued_at: "2026-12-17T12:00:00Z",
  code: "SOS-2026-MABC123",
};

describe("demo certificates", () => {
  it("marks demo rows on the certificate", () => {
    expect(certificateFromRow({ ...row, status: "demo" }).demo).toBe(true);
    expect(certificateFromRow({ ...row, status: "active" }).demo).toBe(false);
    expect(certificateFromRow({ ...row, kind: "final", status: "demo" }).demo).toBe(true);
  });

  it("counts active and demo certificates as issued, never revoked ones", () => {
    expect(isIssuedCertificate({ status: "active" })).toBe(true);
    expect(isIssuedCertificate({ status: "demo" })).toBe(true);
    expect(isIssuedCertificate({ status: "revoked" })).toBe(false);
  });
});
