# Comemorações, emblemas e novas conquistas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Comemorações sóbrias e proporcionais para aula, simulado, módulo, conquista e nível; emblemas próprios; 11 conquistas.

**Architecture:** As regras de conquista continuam puras em `gamification.ts`. Um módulo puro `celebrations.ts` compara o estado atual com o que a conta já viu, guardado em `localStorage`, e gera os eventos. O `CelebrationHost`, no `AppShell`, mostra a fila de cartões. As páginas de aula e simulado ganham comemorações locais. Toda animação usa `framer-motion` e cai para um aparecimento simples com `useCalmMotion`.

**Tech Stack:** React, framer-motion, Tailwind, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-comemoracoes-design.md`

## Global Constraints

- Tom sóbrio: sem confete, sem som; cores do app (`primary`, `success`), selo, batimento, brilho discreto.
- Com `useCalmMotion() === true`: sem deslocamento, escala ou desenho de traço; só opacidade e duração ≤ 200 ms, e contagens mostram o valor final na hora.
- Textos em português, iguais aos abaixo.
- Chave do `localStorage`: `sos-celebrations:<userId>`.
- XP: aula `+50`, simulado `+100`, módulo `+200` (`XP_RULES`).

## Review Focus

- Primeira carga com dados ainda chegando: não pode marcar "visto" com tudo vazio e depois comemorar tudo. Teste em Task 3 (`ready` falso não gera eventos nem grava).
- Conquista que some e volta (Testador restaurando e reaplicando): volta a comemorar. Teste em Task 3.
- Nível que desce: atualiza o visto sem comemorar. Teste em Task 3.
- Várias conquistas de uma vez: entram em fila, uma por vez. Teste em Task 4.
- `localStorage` indisponível ou com JSON inválido: tratado como primeira visita, sem erro. Teste em Task 3.

---

### Task 1: Seis conquistas novas

**Files:**

- Modify: `src/lib/gamification.ts`, `src/hooks/use-gamification.ts`, `src/components/profile/ProfileAchievements.tsx` (`progressLabel`)
- Test: `src/lib/gamification.test.ts`

**Interfaces:**

- Produces:
  - `AchievementKey` ganha `"first_lesson" | "first_try" | "perfect_score" | "halfway" | "week_streak" | "study_hours"`
  - `ACHIEVEMENT_KEYS`, na ordem: first_lesson, first_module, first_try, high_score, perfect_score, certified_student, study_streak, week_streak, study_hours, halfway, final_master
  - `AchievementInput` ganha `lessonsCompleted: number; firstTryPass: boolean; studySeconds: number`
  - `AchievementStatus.unit` ganha `"hours"`
  - `useGamification()` passa a devolver também `ready: boolean`: todas as consultas usadas carregaram (caminho, perfil, certificados, tentativas, conquistas e, para o Testador, os ajustes)

- [ ] **Step 1: Testes que falham**

Os testes usam `byKey(input)` como os existentes. A base completa a entrada com `lessonsCompleted: 0, firstTryPass: false, studySeconds: 0`.

```ts
it("lists the eleven achievements in order", () => {
  expect(evaluateAchievements(base).map((a) => a.key)).toEqual([...ACHIEVEMENT_KEYS]);
  expect(ACHIEVEMENT_KEYS).toHaveLength(11);
});
it("unlocks the new achievements from real data", () => {
  const all = byKey({
    ...base,
    lessonsCompleted: 1,
    firstTryPass: true,
    highScore: 100,
    longestStreak: 7,
    studySeconds: 5 * 3600,
    completedModules: 2,
    totalModules: 4,
  });
  for (const k of [
    "first_lesson",
    "first_try",
    "perfect_score",
    "week_streak",
    "study_hours",
    "halfway",
  ] as const)
    expect(all[k].unlocked).toBe(true);
});
it("halfway rounds up and never unlocks without modules", () => {
  expect(byKey({ ...base, completedModules: 1, totalModules: 3 }).halfway.unlocked).toBe(false);
  expect(byKey({ ...base, completedModules: 2, totalModules: 3 }).halfway.unlocked).toBe(true);
  expect(byKey({ ...base, totalModules: 0 }).halfway.unlocked).toBe(false);
});
it("counts study time in whole hours", () => {
  const s = byKey({ ...base, studySeconds: 3 * 3600 + 1800 }).study_hours;
  expect([s.current, s.target, s.unit, s.unlocked]).toEqual([3, 5, "hours", false]);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/gamification.test.ts`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

Textos (title / description / hint):

- first_lesson: "Primeira aula" / "Concluiu a primeira aula." / "Conclua uma aula."
- first_try: "Aprovado de primeira" / "Passou em um simulado na primeira tentativa." / "Passe em um simulado na primeira tentativa."
- perfect_score: "Nota máxima" / "Tirou 100% em um simulado final." / "Tire 100% em um simulado final."
- halfway: "Meio caminho" / "Concluiu metade dos módulos da formação." / "Conclua metade dos módulos da formação." (alvo `Math.ceil(total/2)`; alvo 0 nunca desbloqueia)
- week_streak: "Uma semana de estudo" / "Estudou 7 dias seguidos." / "Estude 7 dias seguidos." (`unit: "days"`)
- study_hours: "Cinco horas de estudo" / "Registrou 5 horas de estudo." / "Registre 5 horas de estudo." (`current = Math.floor(seconds/3600)`, `unit: "hours"`)

Em `useGamification`: `lessonsCompleted = input.lessonsCompleted`; `firstTryPass = attempts.some(a => a.passed && a.attempt_number === 1)`; `studySeconds = totalSeconds` (de `useLearningPath`). Em `progressLabel`, para `"hours"`: `${current} de ${target} horas`.

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run src/lib`. Esperado: PASS.

- [ ] **Step 5: Commit** — `feat(conquistas): seis conquistas novas`

### Task 2: Emblemas próprios

**Files:**

- Create: `src/components/achievements/AchievementBadge.tsx`
- Test: `src/components/achievements/AchievementBadge.test.tsx`
- Modify: `src/components/profile/ProfileAchievements.tsx`, `src/routes/_authenticated/dashboard.tsx` (trocar `ACHIEVEMENT_ICONS` pelo emblema e apagar `ACHIEVEMENT_ICONS`)

**Interfaces:**

- Produces: `AchievementBadge({ achievementKey, unlocked, size = 44, className }: { achievementKey: AchievementKey; unlocked: boolean; size?: number; className?: string }): JSX.Element`. É um `<svg aria-hidden data-badge={key} data-state={unlocked ? "unlocked" : "locked"}>`.

- [ ] **Step 1: Teste que falha**

```tsx
it("draws one badge per achievement, dashed when locked", () => {
  for (const key of ACHIEVEMENT_KEYS) {
    const { container, unmount } = render(
      <AchievementBadge achievementKey={key} unlocked={false} />,
    );
    const svg = container.querySelector(`svg[data-badge="${key}"]`)!;
    expect(svg.getAttribute("data-state")).toBe("locked");
    expect(svg.querySelector("[stroke-dasharray]")).not.toBeNull();
    unmount();
  }
});
it("is filled when unlocked", () => {
  const { container } = render(<AchievementBadge achievementKey="final_master" unlocked />);
  expect(container.querySelector("svg")!.getAttribute("data-state")).toBe("unlocked");
  expect(container.querySelector("[stroke-dasharray]")).toBeNull();
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/achievements`.

- [ ] **Step 3: Implementar**

Moldura de selo serrilhado (mesmo desenho do `Seal` de `ValidationResult`), com um glifo central por chave, em traço de 2 px desenhado à mão em `viewBox 0 0 48 48`:

- first_lesson: livro aberto
- first_module: livro com marcador
- first_try: alvo com seta
- high_score: estrela
- perfect_score: estrela dentro de um círculo
- certified_student: fita de certificado
- study_streak: chama
- week_streak: chama com 7 traços
- study_hours: relógio
- halfway: meia-lua de progresso
- final_master: cruz de primeiros socorros sobre um batimento

Cores:

- desbloqueado: moldura `currentColor` sobre `text-primary`, glifo branco;
- bloqueado: moldura com `stroke-dasharray="3 3"`, sem preenchimento, glifo em `text-muted-foreground/60`.

- [ ] **Step 4: Rodar e ver passar.** Depois trocar os usos e rodar `npx vitest run`.

- [ ] **Step 5: Commit** — `feat(conquistas): emblemas próprios`

### Task 3: O que a conta já viu

**Files:**

- Create: `src/lib/celebrations.ts`
- Test: `src/lib/celebrations.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export interface SeenState {
    keys: string[];
    level: number;
  }
  export type CelebrationEvent =
    | { kind: "achievement"; key: AchievementKey }
    | { kind: "level"; level: number };
  export function diffCelebrations(
    seen: SeenState | null,
    current: { unlockedKeys: AchievementKey[]; level: number },
  ): { events: CelebrationEvent[]; next: SeenState };
  export function loadSeen(userId: string): SeenState | null;
  export function saveSeen(userId: string, state: SeenState): void;
  ```

- [ ] **Step 1: Testes que falham**

```ts
it("marks everything as seen on the first visit, silently", () => {
  expect(diffCelebrations(null, { unlockedKeys: ["first_lesson"], level: 3 })).toEqual({
    events: [],
    next: { keys: ["first_lesson"], level: 3 },
  });
});
it("celebrates new achievements in ACHIEVEMENT_KEYS order, then a level up", () => {
  const r = diffCelebrations(
    { keys: [], level: 1 },
    { unlockedKeys: ["high_score", "first_lesson"], level: 2 },
  );
  expect(r.events).toEqual([
    { kind: "achievement", key: "first_lesson" },
    { kind: "achievement", key: "high_score" },
    { kind: "level", level: 2 },
  ]);
});
it("forgets lost achievements so they celebrate again, and never celebrates a lower level", () => {
  const lost = diffCelebrations({ keys: ["halfway"], level: 4 }, { unlockedKeys: [], level: 2 });
  expect(lost).toEqual({ events: [], next: { keys: [], level: 2 } });
  expect(diffCelebrations(lost.next, { unlockedKeys: ["halfway"], level: 2 }).events).toEqual([
    { kind: "achievement", key: "halfway" },
  ]);
});
it("treats unreadable storage as a first visit", () => {
  localStorage.setItem("sos-celebrations:u1", "{nope");
  expect(loadSeen("u1")).toBeNull();
  saveSeen("u1", { keys: ["first_lesson"], level: 1 });
  expect(loadSeen("u1")).toEqual({ keys: ["first_lesson"], level: 1 });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/celebrations.test.ts`.

- [ ] **Step 3: Implementar.** `loadSeen` e `saveSeen` envolvem o acesso em `try/catch`. `loadSeen` valida a forma do objeto e devolve null quando não bate.

- [ ] **Step 4: Rodar e ver passar.**

- [ ] **Step 5: Commit** — `feat(comemoracoes): registro do que a conta já viu`

### Task 4: Fila de cartões de conquista e de nível

**Files:**

- Create: `src/components/celebrations/CelebrationQueue.tsx`, `src/components/celebrations/CelebrationHost.tsx`
- Test: `src/components/celebrations/CelebrationQueue.test.tsx`
- Modify: `src/components/AppShell.tsx` (renderizar `<CelebrationHost />` uma vez, só com usuário logado)

**Interfaces:**

- Consumes: Task 1 (`useGamification().ready`, `achievements`, `level`), Task 2 (`AchievementBadge`), Task 3
- Produces:
  - `CelebrationQueue({ events, achievements, onDone }: { events: CelebrationEvent[]; achievements: AchievementStatus[]; onDone: () => void })`: mostra um cartão por vez. Cada cartão fica 5 s, fecha com o botão "Fechar" e avança para o próximo. `onDone` é chamado quando a fila esvazia.
  - `CelebrationHost()`: com `ready` verdadeiro, roda `diffCelebrations(loadSeen(uid), …)`, grava `next` com `saveSeen` e acrescenta os eventos à fila. Com `ready` falso, não faz nada.

- [ ] **Step 1: Testes que falham** (com `vi.useFakeTimers()`)

```tsx
it("shows one card at a time and moves on after 5 seconds", () => {
  const onDone = vi.fn();
  render(
    <CelebrationQueue
      events={[
        { kind: "achievement", key: "first_lesson" },
        { kind: "level", level: 2 },
      ]}
      achievements={evaluateAchievements(base)}
      onDone={onDone}
    />,
  );
  expect(screen.getByText("Conquista desbloqueada")).toBeTruthy();
  expect(screen.getByText("Primeira aula")).toBeTruthy();
  expect(screen.queryByText("Nível 2")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(screen.getByText("Nível 2")).toBeTruthy();
  expect(screen.getByText("Estudante de Socorro")).toBeTruthy();
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(onDone).toHaveBeenCalledOnce();
});
it("closes a card with the Fechar button", () => {
  render(
    <CelebrationQueue
      events={[{ kind: "achievement", key: "halfway" }]}
      achievements={evaluateAchievements(base)}
      onDone={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
  expect(screen.queryByText("Meio caminho")).toBeNull();
});
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar**

Cartão fixo no canto inferior direito (centralizado acima da barra no celular), dentro de uma região `role="status" aria-live="polite"`:

- conquista: rótulo "Conquista desbloqueada", emblema de 56 px que entra com escala 1.25→1 e rotação -8°→0 (o carimbo), título e descrição. Um brilho diagonal atravessa o emblema uma vez.
- nível: rótulo "Novo nível", "Nível N" (o número entra de baixo para cima) e o título do nível.

Use `AnimatePresence`; quando `useCalmMotion()` for verdadeiro, só opacidade.

- [ ] **Step 4: Rodar e ver passar**, e depois `npx vitest run`.

- [ ] **Step 5: Commit** — `feat(comemoracoes): cartões de conquista e de nível`

### Task 5: Aula concluída

**Files:**

- Create: `src/components/celebrations/LessonCompleteBurst.tsx`
- Test: `src/components/celebrations/LessonCompleteBurst.test.tsx`
- Modify: `src/routes/modulos.$slug.aula.$lessonSlug.tsx` (`handleFinishLesson`)

**Interfaces:**

- Produces: `LessonCompleteBurst({ xp, onDone }: { xp: number; onDone: () => void })`. Sobreposição com o check que se desenha, o texto "Aula concluída" e `+{xp} XP` subindo. Chama `onDone` depois de 1200 ms, ou 400 ms com `useCalmMotion`.

- [ ] **Step 1: Teste que falha**

```tsx
it("shows the lesson XP and finishes after 1.2 s", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  render(<LessonCompleteBurst xp={50} onDone={onDone} />);
  expect(screen.getByText("Aula concluída")).toBeTruthy();
  expect(screen.getByText("+50 XP")).toBeTruthy();
  act(() => {
    vi.advanceTimersByTime(1199);
  });
  expect(onDone).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(onDone).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar e ligar.** Em `handleFinishLesson`, depois das invalidações, trocar `toast.success("Aula concluída.")` e `navigate(...)` por um estado `finished`. A página renderiza `<LessonCompleteBurst xp={XP_RULES.lesson} onDone={() => navigate({ to: "/modulos/$slug", params: { slug } })} />`. A sobreposição tem `role="status"`.

- [ ] **Step 4: Rodar e ver passar**, e depois `npx vitest run`.

- [ ] **Step 5: Commit** — `feat(comemoracoes): aula concluída`

### Task 6: Simulado aprovado e módulo concluído

**Files:**

- Create: `src/components/celebrations/ModuleCompleteCelebration.tsx`, `src/hooks/use-count-up.ts`
- Test: `src/components/celebrations/ModuleCompleteCelebration.test.tsx`, `src/hooks/use-count-up.test.ts`
- Modify: `src/routes/modulos.$slug.simulado.tsx`

**Interfaces:**

- Produces:
  - `useCountUp(target: number, durationMs: number): number`: conta de 0 até `target` com easing de saída. Com `useCalmMotion`, devolve `target` desde o início.
  - `ModuleCompleteCelebration({ moduleTitle, score, xp }: { moduleTitle: string; score: number; xp: number })`. Mostra o título "Módulo concluído", o texto "Você concluiu {moduleTitle} com {score}% no simulado final.", um traço de eletrocardiograma que se desenha (`ecgPath` de `CertificateSheet`), o selo carimbado, `+{xp} XP` contando e um `Link` "Ver certificado" para `/certificados`.

- [ ] **Step 1: Testes que falham**

```ts
it("counts up to the target and lands exactly on it", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useCountUp(300, 1000));
  expect(result.current).toBe(0);
  act(() => {
    vi.advanceTimersByTime(1100);
  });
  expect(result.current).toBe(300);
});
```

```tsx
it("celebrates the module with its XP and a way to the certificate", () => {
  render(<ModuleCompleteCelebration moduleTitle="Engasgo" score={92} xp={300} />);
  expect(screen.getByRole("heading", { name: "Módulo concluído" })).toBeTruthy();
  expect(screen.getByText(/Engasgo com 92%/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Ver certificado" }).getAttribute("href")).toContain(
    "/certificados",
  );
});
```

O `Link` é mockado como em `ProfileTrail.test.tsx`. `useCountUp` deve usar `requestAnimationFrame`; com fake timers, o Vitest também avança o `requestAnimationFrame`. Se não avançar, use `setTimeout` de 16 ms e registre a decisão.

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar e ligar**

- Em `simulado.tsx`, guardar um estado `moduleCompleted`: verdadeiro quando `issueModuleCertificate` devolve um certificado sem lançar erro, e a tentativa não é treino.
- Se `quizPassed && moduleCompleted && !finishedAsPractice`, renderizar `<ModuleCompleteCelebration xp={XP_RULES.quizPassed + XP_RULES.moduleCompleted} …/>`, seguido dos mesmos botões do painel atual.
- Senão, manter o painel de aprovação. O selo (`Check`) passa a entrar com o carimbo, e a nota usa `useCountUp(quizScore, 900)`.

- [ ] **Step 4: Rodar e ver passar**, e depois `npx vitest run` e `npx tsc --noEmit -p .`.

- [ ] **Step 5: Commit** — `feat(comemoracoes): simulado aprovado e módulo concluído`
