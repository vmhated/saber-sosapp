import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { ModuleCompleteCelebration } from "./ModuleCompleteCelebration";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

describe("ModuleCompleteCelebration", () => {
  it("celebrates the module with its XP and a way to the certificate", () => {
    render(<ModuleCompleteCelebration moduleTitle="Engasgo" score={92} xp={300} />);
    expect(screen.getByRole("heading", { name: "Módulo concluído" })).toBeTruthy();
    expect(screen.getByText(/Engasgo com 92%/)).toBeTruthy();
    expect(screen.getByText(/XP/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver certificado" }).getAttribute("href")).toBe(
      "/certificados",
    );
  });
});
