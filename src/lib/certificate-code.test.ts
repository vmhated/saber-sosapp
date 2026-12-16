import { describe, expect, it } from "vitest";
import { parseCertificateCode } from "./certificate-code";

describe("parseCertificateCode", () => {
  it("accepts any case and stray spaces", () => {
    expect(parseCertificateCode("  sos-2026-final-88a31c ")).toBe("SOS-2026-FINAL-88A31C");
    expect(parseCertificateCode("SOS - 2026 - M4F2A1C")).toBe("SOS-2026-M4F2A1C");
  });

  it("accepts the verification link, with or without extras", () => {
    const site = "https://saber-sosapp.lovable.app/certificados/validar/";
    expect(parseCertificateCode(`${site}SOS-2026-M4F2A1C`)).toBe("SOS-2026-M4F2A1C");
    expect(parseCertificateCode(`${site}sos-2026-m4f2a1c/?utm=x#topo`)).toBe("SOS-2026-M4F2A1C");
    expect(parseCertificateCode("saber-sosapp.lovable.app/certificados/validar/A1B2")).toBe("A1B2");
  });

  it("turns long dashes back into hyphens", () => {
    expect(parseCertificateCode("SOS–2026—M4F2A1C")).toBe("SOS-2026-M4F2A1C");
  });

  it("keeps the older code formats", () => {
    expect(parseCertificateCode("MOD-SUPORT-1A2B3C")).toBe("MOD-SUPORT-1A2B3C");
    expect(parseCertificateCode("0F9A12BC34")).toBe("0F9A12BC34");
  });

  it("has nothing to look up on the empty page", () => {
    expect(parseCertificateCode("   ")).toBe("");
    expect(parseCertificateCode("CONSULTA")).toBe("");
    expect(parseCertificateCode("https://x.app/certificados/validar/CONSULTA")).toBe("");
  });

  it("survives a malformed percent sign", () => {
    expect(parseCertificateCode("50%")).toBe("50%");
  });
});
