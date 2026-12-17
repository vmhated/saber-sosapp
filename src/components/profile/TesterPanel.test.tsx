import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TesterPanel } from "./TesterPanel";

const achievements = [
  { key: "first_module" as const, title: "Primeiro módulo" },
  { key: "high_score" as const, title: "Excelência no simulado" },
];

function show(overrides: Partial<Parameters<typeof TesterPanel>[0]> = {}) {
  const onApply = vi.fn().mockResolvedValue(undefined);
  const onReset = vi.fn().mockResolvedValue(undefined);
  render(
    <TesterPanel
      initial={{ xp: 0, achievementKeys: [], moduleIds: [], includeFinal: false }}
      achievements={achievements}
      modules={[
        { id: "m1", title: "Suporte Básico de Vida", hasRealCertificate: false },
        { id: "m2", title: "Engasgo", hasRealCertificate: true },
      ]}
      hasRealFinal={false}
      onApply={onApply}
      onReset={onReset}
      {...overrides}
    />,
  );
  return { onApply, onReset };
}

const xpInput = () => screen.getByLabelText("XP") as HTMLInputElement;
/** Clicks "Aplicar" once the previous apply has finished, as a person would. */
const apply = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Aplicar" }));

describe("TesterPanel", () => {
  it("sets the XP to the minimum of the chosen level", () => {
    show();
    fireEvent.change(screen.getByLabelText("Nível"), { target: { value: "5" } });
    expect(xpInput().value).toBe("1400");
  });

  it("saves a negative, empty or fractional XP as a whole number of at least 0", async () => {
    const { onApply } = show();
    fireEvent.change(xpInput(), { target: { value: "-50" } });
    await apply();
    await waitFor(() =>
      expect(onApply).toHaveBeenLastCalledWith(expect.objectContaining({ xp: 0 })),
    );

    fireEvent.change(xpInput(), { target: { value: "12.7" } });
    await apply();
    await waitFor(() =>
      expect(onApply).toHaveBeenLastCalledWith(expect.objectContaining({ xp: 12 })),
    );

    fireEvent.change(xpInput(), { target: { value: "" } });
    await apply();
    await waitFor(() =>
      expect(onApply).toHaveBeenLastCalledWith(expect.objectContaining({ xp: 0 })),
    );
  });

  it("disables a module that already has a real certificate", () => {
    show();
    const real = screen.getByRole("checkbox", { name: /Engasgo/ }) as HTMLInputElement;
    expect(real.disabled).toBe(true);
    expect(real.checked).toBe(false);
    expect(screen.getByText(/Já emitido/)).toBeTruthy();
  });

  it("sends empty choices when everything is unchecked", async () => {
    const { onApply } = show({
      initial: { xp: 900, achievementKeys: ["high_score"], moduleIds: ["m1"], includeFinal: true },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /Suporte Básico de Vida/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Formação completa/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Excelência no simulado/ }));
    await apply();
    await waitFor(() =>
      expect(onApply).toHaveBeenCalledWith({
        xp: 900,
        achievementKeys: [],
        moduleIds: [],
        includeFinal: false,
      }),
    );
  });

  it("restores the real progress", async () => {
    const { onReset } = show();
    fireEvent.click(screen.getByRole("button", { name: "Restaurar progresso real" }));
    await waitFor(() => expect(onReset).toHaveBeenCalledOnce());
  });

  it("follows the saved values when they change after applying", () => {
    const props = {
      achievements,
      modules: [{ id: "m1", title: "Suporte Básico de Vida", hasRealCertificate: false }],
      hasRealFinal: false,
      onApply: vi.fn(),
      onReset: vi.fn(),
    };
    const { rerender } = render(
      <TesterPanel
        {...props}
        initial={{ xp: 0, achievementKeys: [], moduleIds: [], includeFinal: false }}
      />,
    );
    rerender(
      <TesterPanel
        {...props}
        initial={{ xp: 2000, achievementKeys: [], moduleIds: ["m1"], includeFinal: false }}
      />,
    );
    expect(xpInput().value).toBe("2000");
    expect(
      (screen.getByRole("checkbox", { name: /Suporte Básico de Vida/ }) as HTMLInputElement)
        .checked,
    ).toBe(true);
  });
});
