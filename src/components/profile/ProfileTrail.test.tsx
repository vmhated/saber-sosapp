import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { ProfileTrail } from "./ProfileTrail";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params }: { children: ReactNode; to: string; params?: object }) => (
    <a href={`${to}#${JSON.stringify(params ?? {})}`}>{children}</a>
  ),
}));

const lesson = (slug: string) => ({ id: slug, slug, title: `Aula ${slug}` });

function state(
  slug: string,
  opts: { lessons: number; done: number; passed: boolean; unlocked: boolean },
) {
  const lessons = Array.from({ length: opts.lessons }, (_, i) => lesson(`${slug}-${i + 1}`));
  return {
    module: { id: slug, slug, title: `Módulo ${slug}` },
    lessons,
    completedCount: opts.done,
    percent: 0,
    unlocked: opts.unlocked,
    passed: opts.passed,
    bestScore: opts.passed ? 95 : 0,
    secondsSpent: 0,
    nextLesson: lessons[opts.done] ?? null,
    smartRecommendation: null,
  } as any;
}

describe("ProfileTrail", () => {
  it("marks done, current and locked modules with the right actions", () => {
    render(
      <ProfileTrail
        states={[
          state("a", { lessons: 2, done: 2, passed: true, unlocked: true }),
          state("b", { lessons: 3, done: 1, passed: false, unlocked: true }),
          state("c", { lessons: 2, done: 0, passed: false, unlocked: false }),
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");

    expect(within(items[0]).getByText(/Concluído com 95%/)).toBeTruthy();
    expect(within(items[0]).getByRole("link", { name: /Rever módulo/ })).toBeTruthy();

    expect(items[1].getAttribute("aria-current")).toBe("step");
    expect(within(items[1]).getByText(/Próxima aula: Aula b-2/)).toBeTruthy();
    const cont = within(items[1]).getByRole("link", { name: "Continuar aula" });
    expect(cont.getAttribute("href")).toContain('"lessonSlug":"b-2"');

    expect(within(items[2]).getByText(/Liberado ao concluir Módulo b/)).toBeTruthy();
    expect(within(items[2]).queryByRole("link")).toBeNull();
  });

  it("sends the student to the quiz once every lesson is done", () => {
    render(
      <ProfileTrail
        states={[state("a", { lessons: 2, done: 2, passed: false, unlocked: true })]}
      />,
    );
    expect(screen.getByText(/Falta o simulado final/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Fazer simulado" })).toBeTruthy();
  });
});
