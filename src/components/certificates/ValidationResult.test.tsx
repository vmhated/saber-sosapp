import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { CertificateValidationResult } from "@/lib/certificates.functions";
import { ValidationResult } from "./ValidationResult";

vi.mock("@/lib/certificates.functions", () => ({}));

const valid: CertificateValidationResult = {
  found: true,
  status: "ACTIVE",
  id: "1",
  code: "SOS-2026-M4F2A1C",
  kind: "module",
  student_name: "Maria Silva",
  module_name: "Suporte Básico de Vida",
  score: 92.4,
  hours: 1,
  study_time_seconds: 2700,
  issued_at: "2026-08-12T15:00:00Z",
  message: "",
};

function show(props: Partial<Parameters<typeof ValidationResult>[0]>) {
  const onRetry = vi.fn();
  const onOpenCertificate = vi.fn();
  render(
    <ValidationResult
      code="SOS-2026-M4F2A1C"
      result={undefined}
      failed={false}
      totalModules={4}
      onRetry={onRetry}
      onOpenCertificate={onOpenCertificate}
      {...props}
    />,
  );
  return { onRetry, onOpenCertificate };
}

describe("ValidationResult", () => {
  it("never calls a certificate missing when the lookup failed", () => {
    const { onRetry } = show({ failed: true });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Não foi possível consultar agora",
    );
    expect(screen.queryByText(/não encontrado/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps a confirmed answer when a later refresh fails", () => {
    show({ result: valid, failed: true });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Certificado válido");
  });

  it("shows the real study time, as the certificate does, not whole hours", () => {
    const { onOpenCertificate } = show({ result: valid });
    // Once in the answer and once on the certificate next to it.
    expect(screen.getAllByText("Maria Silva")).toHaveLength(2);
    expect(screen.getAllByText("45min")).toHaveLength(2);
    expect(screen.getAllByText("92%")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /ver certificado completo/i }));
    expect(onOpenCertificate).toHaveBeenCalledOnce();
  });

  it("explains a revoked certificate and does not offer it", () => {
    show({
      result: {
        found: true,
        status: "REVOKED",
        code: "SOS-2026-M4F2A1C",
        revoked_at: "2026-09-01T15:00:00Z",
        revocation_reason: "Emitido por engano.",
        message: "",
      },
    });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Certificado revogado");
    expect(screen.getByText("Emitido por engano.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the code that was not found", () => {
    show({ code: "SOS-X", result: { found: false, status: "NOT_FOUND", message: "" } });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Certificado não encontrado",
    );
    expect(screen.getByText("SOS-X")).toBeTruthy();
  });

  it("never calls a demo certificate valid", () => {
    show({ result: { found: true, status: "DEMO", code: "SOS-2026-MDEMO1", message: "" } });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Certificado de demonstração",
    );
    expect(
      screen.getByText(
        "Gerado por uma conta de teste do S.O.S Saber. Não comprova nenhum curso e não tem validade.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("SOS-2026-MDEMO1")).toBeTruthy();
    expect(screen.queryByText(/certificado válido/i)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
