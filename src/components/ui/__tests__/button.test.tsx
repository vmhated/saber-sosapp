import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Button } from "../button";

describe("Button tactile feedback", () => {
  it("renders idle state and triggers onClick", () => {
    const onClick = vi.fn();
    const { getByRole } = render(<Button onClick={onClick}>Iniciar Formação</Button>);

    const btn = getByRole("button", { name: "Iniciar Formação" });
    expect(btn).not.toBeDisabled();
    expect(btn.getAttribute("aria-busy")).toBeNull();
    expect(btn.getAttribute("data-loading")).toBeNull();

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables interaction and shows loadingText when loading is true", () => {
    const onClick = vi.fn();
    const { getByRole } = render(
      <Button loading loadingText="Salvando..." onClick={onClick}>
        Salvar Alterações
      </Button>,
    );

    const btn = getByRole("button", { name: "Salvando..." });
    expect(btn).toBeDisabled();
    expect(btn.getAttribute("aria-busy")).toBe("true");
    expect(btn.getAttribute("data-loading")).toBe("true");

    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders asChild slot cleanly with loading metadata", () => {
    const { getByRole } = render(
      <Button asChild loading>
        <a href="/modulos">Explorar Módulos</a>
      </Button>,
    );

    const link = getByRole("link", { name: "Explorar Módulos" });
    expect(link.getAttribute("aria-busy")).toBe("true");
    expect(link.getAttribute("data-loading")).toBe("true");
  });
});
