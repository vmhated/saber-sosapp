# Cargo Testador Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um cargo "Testador" que define o próprio XP/nível, as conquistas e os certificados de demonstração no perfil, sem que nada disso passe por verdadeiro.

**Architecture:** Novo valor `tester` em `platform_role`. Os ajustes ficam na tabela `tester_overrides`, que tem RLS restrita ao dono com o cargo. Os certificados de demonstração são linhas `status = 'demo'` criadas por RPC `SECURITY DEFINER`. `useGamification` aplica os ajustes por uma função pura, a validação pública ganha o status `DEMO` e o perfil ganha o painel "Modo de teste".

**Tech Stack:** TanStack Start + React, Supabase (Postgres/RLS/RPC), React Query, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-cargo-testador-design.md`

## Global Constraints

- Rótulo do cargo: "Testador". Valor no banco: `tester`.
- Faixa visível na folha e nas listas: "Demonstração".
- Resposta da validação pública para `demo`: título "Certificado de demonstração", texto "Gerado por uma conta de teste do S.O.S Saber. Não comprova nenhum curso e não tem validade."
- Nível escolhido → XP = `LEVEL_THRESHOLDS[nivel - 1]`. XP é inteiro ≥ 0.
- O Testador nunca cria certificado `active` e nunca altera outra conta. O Super Admin não ganha o painel.
- Migrações não são aplicadas daqui: o usuário as aplica no Supabase/Lovable. `src/integrations/supabase/types.ts` é atualizado à mão.
- Limitação aceita: se o Testador tiver demonstração de um módulo e depois emitir o certificado real dele, a emissão falha pelo índice único. "Restaurar" resolve isso. Não alterar `issue_module_certificate`.

## Review Focus

- Módulo com certificado real já emitido: o painel mostra "Já emitido" com a caixa desmarcada e desativada, e a RPC também ignora esse módulo. Teste no Task 5.
- XP digitado negativo, vazio ou fracionado: é salvo como inteiro ≥ 0, com vazio virando 0. Teste no Task 5.
- Desmarcar todos os certificados: aplicar envia lista vazia e a RPC apaga as demonstrações. Teste no Task 5.
- Cargo retirado com o ajuste ainda salvo: o ajuste é ignorado e vale o progresso real. Teste no Task 2 (`activeTesterOverrides`).
- Código de demonstração digitado na validação pública: nunca aparece "Certificado válido". Teste no Task 4.

---

### Task 1: Banco — cargo, tabela de ajustes, RPCs e validação

**Files:**

- Create: `supabase/migrations/20261217000000_tester_role_enum.sql`
- Create: `supabase/migrations/20261217000100_tester_mode.sql`
- Modify: `src/integrations/supabase/types.ts`

**Interfaces:**

- Produces:
  - tabela `public.tester_overrides(user_id uuid PK → auth.users ON DELETE CASCADE, xp integer NOT NULL CHECK (xp >= 0), achievement_keys text[] NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now())`
  - RPC `tester_set_demo_certificates(p_module_ids uuid[], p_include_final boolean) RETURNS jsonb` → `{ "created": int }`
  - RPC `tester_reset() RETURNS void`
  - `validate_certificate_code` passa a devolver `{ found: true, status: 'DEMO', code, message }` para linhas `demo`

- [ ] **Step 1: Escrever a migração do enum**

Contém só `ALTER TYPE public.platform_role ADD VALUE IF NOT EXISTS 'tester';`. O valor não pode ser usado na mesma transação em que é criado.

- [ ] **Step 2: Escrever a migração do modo de teste**

- Tabela acima, com `ENABLE ROW LEVEL SECURITY` e uma política `FOR ALL TO authenticated` com `USING` e `WITH CHECK` iguais a `user_id = auth.uid() AND public.has_platform_role(auth.uid(), ARRAY['tester']::public.platform_role[])`. Inclui `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated`.
- `tester_set_demo_certificates`: `SECURITY DEFINER`, `SET search_path = public, pg_temp`. Lança exceção se `auth.uid()` for nulo ou não tiver `tester`. Faz:
  1. `DELETE FROM certificates WHERE user_id = uid AND status = 'demo'`;
  2. para cada módulo da lista que não tem nenhuma linha em `certificates` para `(uid, module_id, 'module')`, insere `kind 'module'`, `status 'demo'`, `code = generate_unique_certificate_code('module', slug)`, `score 100`, `hours 1`, `study_time_seconds 3600`, `completion_percentage 100`, snapshots de nome, módulo e foto lidos de `profiles` e `modules`, como em `issue_module_certificate`;
  3. se `p_include_final` e não existe linha `kind 'final'` do uid, insere a final do mesmo jeito, com `module_id NULL` e `module_name_snapshot NULL`.
- `tester_reset`: mesma checagem de cargo. Apaga a linha de `tester_overrides` do uid e as linhas `demo` do uid em `certificates`.
- `REVOKE EXECUTE ... FROM PUBLIC, anon` e `GRANT EXECUTE ... TO authenticated` nas duas funções.
- `CREATE OR REPLACE FUNCTION public.validate_certificate_code(p_code text)`: cópia exata da versão em `20260818160000_real_certification_system.sql`, com um ramo novo depois do `revoked`: `IF v_cert.status = 'demo' THEN RETURN jsonb_build_object('found', true, 'status', 'DEMO', 'code', v_cert.code, 'message', 'Certificado de demonstração, sem validade.'); END IF;`. Manter o `GRANT ... TO anon, authenticated`.

- [ ] **Step 3: Atualizar `types.ts`**

Adicionar `"tester"` aos dois lugares de `platform_role` (linhas ~1945 e ~2109). Adicionar `tester_overrides` em `Tables`, com Row, Insert e Update, e as duas funções em `Functions`.

- [ ] **Step 4: Verificar**

Run: `npx tsc --noEmit -p .`
Expected: nenhum erro novo em relação ao `main`. Rodar antes para saber os erros que já existem.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261217000000_tester_role_enum.sql supabase/migrations/20261217000100_tester_mode.sql src/integrations/supabase/types.ts
git commit -m "feat(testador): cargo tester, ajustes e certificados de demonstração no banco"
```

### Task 2: Regras puras — cargo e ajustes de gamificação

**Files:**

- Modify: `src/lib/platform.ts`, `src/lib/gamification.ts`
- Test: `src/lib/gamification.test.ts` (testes de gamificação); criar `src/lib/platform.test.ts` (teste de `primaryRole`)

**Interfaces:**

- Produces (em `platform.ts`):
  - `PlatformRole` inclui `"tester"`; `ROLE_LABEL.tester = "Testador"`
  - `primaryRole(roles: readonly PlatformRole[]): PlatformRole`, com prioridade super_admin > editor > moderator > tester > student, e `"student"` para lista vazia
- Produces (em `gamification.ts`):
  - `ACHIEVEMENT_KEYS: readonly AchievementKey[]` na ordem de `evaluateAchievements`
  - `xpForLevel(level: number): number`
  - `interface TesterOverrides { xp: number; achievementKeys: AchievementKey[] }`
  - `activeTesterOverrides(roles: readonly string[], row: { xp: number; achievement_keys: string[] } | null | undefined): TesterOverrides | null`
  - `applyTesterOverrides<T extends { xp: { total: number }; level: LevelInfo; achievements: AchievementStatus[] }>(base: T, o: TesterOverrides | null): T & { overridden: boolean }`

- [ ] **Step 1: Escrever os testes que falham**

```ts
it("xpForLevel usa o mínimo do nível e limita a faixa", () => {
  expect(xpForLevel(1)).toBe(0);
  expect(xpForLevel(5)).toBe(1400);
  expect(xpForLevel(0)).toBe(0);
  expect(xpForLevel(99)).toBe(5000);
});
it("activeTesterOverrides ignora o ajuste de quem não é testador", () => {
  const row = { xp: 900, achievement_keys: ["high_score"] };
  expect(activeTesterOverrides(["student"], row)).toBeNull();
  expect(activeTesterOverrides(["tester"], null)).toBeNull();
  expect(activeTesterOverrides(["tester"], row)).toEqual({
    xp: 900,
    achievementKeys: ["high_score"],
  });
});
it("activeTesterOverrides descarta chaves desconhecidas", () => {
  expect(
    activeTesterOverrides(["tester"], { xp: 0, achievement_keys: ["x", "final_master"] })!
      .achievementKeys,
  ).toEqual(["final_master"]);
});
it("applyTesterOverrides troca XP, nível e conquistas", () => {
  const base = {
    xp: { lessons: 50, quizzes: 0, modules: 0, total: 50 },
    level: levelFromXp(50),
    achievements: evaluateAchievements({
      completedModules: 1,
      totalModules: 4,
      certificates: 0,
      highScore: 0,
      longestStreak: 0,
      unlockedKeys: new Set(),
    }),
  };
  const out = applyTesterOverrides(base, { xp: 2000, achievementKeys: ["study_streak"] });
  expect(out.xp.total).toBe(2000);
  expect(out.level.level).toBe(6);
  expect(out.achievements.filter((a) => a.unlocked).map((a) => a.key)).toEqual(["study_streak"]);
  expect(out.overridden).toBe(true);
  expect(applyTesterOverrides(base, null)).toEqual({ ...base, overridden: false });
});
it("primaryRole respeita a prioridade e reconhece tester", () => {
  expect(primaryRole(["tester"])).toBe("tester");
  expect(primaryRole(["tester", "editor"])).toBe("editor");
  expect(primaryRole([])).toBe("student");
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/gamification.test.ts`
Expected: FAIL (funções não exportadas)

- [ ] **Step 3: Implementar em `platform.ts` e `gamification.ts`**

Na conquista ajustada, `unlocked` vale exatamente "está na lista". Os campos `current` e `target` não mudam.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/platform.ts src/lib/gamification.ts src/lib/*.test.ts
git commit -m "feat(testador): regras de ajuste de XP, nível e conquistas"
```

### Task 3: Dados e hooks

**Files:**

- Modify: `src/lib/queries.ts`, `src/hooks/use-platform.ts`, `src/hooks/use-gamification.ts`

**Interfaces:**

- Consumes: Task 1 (tabela e RPCs), Task 2 (`activeTesterOverrides`, `applyTesterOverrides`)
- Produces:
  - `qk.testerOverrides(userId?: string)` → `["tester-overrides", userId ?? "anon"]`
  - `fetchTesterOverrides(userId: string): Promise<{ xp: number; achievement_keys: string[] } | null>` (usa `maybeSingle`)
  - `applyTesterMode(userId: string, input: { xp: number; achievementKeys: AchievementKey[]; moduleIds: string[]; includeFinal: boolean }): Promise<void>`: faz upsert em `tester_overrides` e depois `rpc("tester_set_demo_certificates")`
  - `resetTesterMode(): Promise<void>` → `rpc("tester_reset")`
  - `fetchCertificates` passa a usar `.in("status", ["active", "demo"])`
  - `useRole()` ganha `isTester: boolean`
  - `useTesterOverrides()`: `useQuery` com `enabled: !!user && isTester`
  - `useGamification()` passa a devolver também `overridden: boolean`

- [ ] **Step 1: Implementar as funções e os hooks**

`useGamification` calcula a base como hoje e devolve `applyTesterOverrides(base, activeTesterOverrides(roles, overridesRow))`. Adicionar `roles` e `overridesRow` às dependências do `useMemo`.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit -p .` e `npx vitest run`
Expected: nenhum erro de tipo novo; 64+ testes passando.

- [ ] **Step 3: Commit**

```bash
git add src/lib/queries.ts src/hooks/use-platform.ts src/hooks/use-gamification.ts
git commit -m "feat(testador): leitura e gravação do modo de teste"
```

### Task 4: Certificados de demonstração na folha, nas listas e na validação

**Files:**

- Modify: `src/components/certificates/types.ts`, `src/components/certificates/CertificateSheet.tsx`, `src/components/certificates/ValidationResult.tsx`, `src/lib/certificates.functions.ts`, `src/components/profile/ProfileCertificates.tsx`, `src/routes/_authenticated/certificados.tsx`
- Test: `src/components/certificates/ValidationResult.test.tsx`, criar `src/components/certificates/types.test.ts`

**Interfaces:**

- Produces:
  - `BaseCertificateData.demo?: boolean`, igual a `true` quando `row.status === "demo"` em `certificateFromRow`
  - `CertificateValidationResult.status` inclui `"DEMO"`; `ValidationStatus` inclui `"demo"`
  - `isIssuedCertificate(c: { status: string }): boolean` em `types.ts` (active ou demo)

- [ ] **Step 1: Escrever os testes que falham**

```ts
// ValidationResult.test.tsx
it("never calls a demo certificate valid", () => {
  show({ result: { found: true, status: "DEMO", code: "SOS-2026-MDEMO1", message: "" } });
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Certificado de demonstração");
  expect(screen.queryByText(/certificado válido/i)).toBeNull();
});
// types.test.ts
it("marks demo rows", () => {
  expect(certificateFromRow({ ...row, status: "demo" }).demo).toBe(true);
  expect(certificateFromRow({ ...row, status: "active" }).demo).toBe(false);
  expect(isIssuedCertificate({ status: "demo" })).toBe(true);
  expect(isIssuedCertificate({ status: "revoked" })).toBe(false);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/certificates`
Expected: FAIL

- [ ] **Step 3: Implementar**

- `ValidationResult`: ramo `demo` com `Verdict`, selo `<FlaskConical />` no tom `text-amber-700`, título e texto copiados de Global Constraints, e o código em `<Fact label="Código" …/>`.
- `CertificateSheet`: quando `data.demo`, uma faixa diagonal "DEMONSTRAÇÃO" sobre a folha. Ela também aparece na miniatura e no PDF, porque ambos usam a folha.
- `ProfileCertificates`: chip "Demonstração" ao lado do título quando `cert.status === "demo"`.
- `certificados.tsx`: as duas comparações `c.status === "active"` (linhas ~168 e ~233) passam a `isIssuedCertificate(c)`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/components/certificates`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/certificates src/lib/certificates.functions.ts src/components/profile/ProfileCertificates.tsx src/routes/_authenticated/certificados.tsx
git commit -m "feat(testador): certificados de demonstração marcados e recusados na validação"
```

### Task 5: Painel "Modo de teste" no perfil

**Files:**

- Create: `src/components/profile/TesterPanel.tsx`
- Test: `src/components/profile/TesterPanel.test.tsx`
- Modify: `src/routes/_authenticated/perfil.tsx`, `src/components/profile/ProfileIdentity.tsx`

**Interfaces:**

- Consumes: Task 2 (`ACHIEVEMENT_KEYS`, `xpForLevel`, `levelFromXp`, `LEVEL_THRESHOLDS`), Task 3 (`applyTesterMode`, `resetTesterMode`, `useTesterOverrides`, `isTester`)
- Produces:

  ```ts
  interface TesterPanelProps {
    initial: {
      xp: number;
      achievementKeys: AchievementKey[];
      moduleIds: string[];
      includeFinal: boolean;
    };
    achievements: { key: AchievementKey; title: string }[];
    modules: { id: string; title: string; hasRealCertificate: boolean }[];
    hasRealFinal: boolean;
    onApply: (v: {
      xp: number;
      achievementKeys: AchievementKey[];
      moduleIds: string[];
      includeFinal: boolean;
    }) => Promise<void>;
    onReset: () => Promise<void>;
  }
  export function TesterPanel(props: TesterPanelProps): JSX.Element;
  ```

- [ ] **Step 1: Escrever os testes que falham**

```tsx
it("escolher o nível põe o XP no mínimo dele", () => {
  /* select "Nível" → 5; input "XP" tem valor "1400" */
});
it("XP negativo, vazio ou fracionado vira inteiro ≥ 0", async () => {
  /* digita "-50" em XP, clica "Aplicar" → onApply recebe xp: 0; digita "12.7" → xp: 12 */
});
it("módulo com certificado real fica desativado como 'Já emitido'", () => {
  /* checkbox do módulo com hasRealCertificate é disabled e o rótulo contém "Já emitido" */
});
it("desmarcar tudo envia listas vazias", async () => {
  /* initial com moduleIds ["m1"] e includeFinal true; desmarca; Aplicar → onApply com moduleIds [] e includeFinal false */
});
it("Restaurar chama onReset", async () => {
  /* clica "Restaurar progresso real" → onReset chamado uma vez */
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/profile/TesterPanel.test.tsx`
Expected: FAIL (módulo não existe)

- [ ] **Step 3: Implementar `TesterPanel`**

Seção recolhível intitulada "Modo de teste", com o texto "Só você vê estes ajustes. Os certificados criados aqui saem como demonstração e não têm validade." Campos:

- "Nível": `select` de 1 a 9, com o título do nível;
- "XP": `input type=number min=0`. O nível mostrado acompanha o XP;
- "Conquistas": checkboxes;
- "Certificados": um checkbox por módulo, mais "Formação completa";
- botões "Aplicar" e "Restaurar progresso real", com estado de carregamento nos dois.

- [ ] **Step 4: Ligar no perfil**

- Em `perfil.tsx`, só quando `isTester`, renderizar o `TesterPanel` logo abaixo de `ProfileSummary`.
- O `initial` vem do que está na tela: `gamification.xp.total`, as conquistas desbloqueadas, os `module_id` das linhas `demo` e se existe final `demo`.
- `hasRealCertificate` vale para módulos com linha `active`.
- `onApply` chama `applyTesterMode`, invalida `qk.testerOverrides`, `qk.certificates` e `qk.achievements`, e mostra o toast "Modo de teste aplicado.".
- `onReset` chama `resetTesterMode`, faz as mesmas invalidações e mostra o toast "Progresso real restaurado.".
- Em caso de erro: toast `Não foi possível aplicar: ${message}`.
- Em `ProfileIdentity`, nova prop `xpOverridden?: boolean`. Quando ela vale `true`, o detalhamento de XP por aulas, simulados e módulos dá lugar à linha "XP definido no modo de teste". O rótulo `ROLE_LABELS.tester = "Testador"`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run`
Expected: PASS em tudo

- [ ] **Step 6: Commit**

```bash
git add src/components/profile src/routes/_authenticated/perfil.tsx
git commit -m "feat(testador): painel Modo de teste no perfil"
```

### Task 6: Admin — atribuir e exibir o cargo

**Files:**

- Modify: `src/components/admin/ChangeRoleModal.tsx`, `src/lib/admin-users.functions.ts`, `src/routes/_authenticated/admin/usuarios.index.tsx`

**Interfaces:**

- Consumes: Task 2 (`primaryRole`, `PlatformRole` com `tester`)

- [ ] **Step 1: Implementar**

- `ChangeRoleModal.ROLES_INFO`: nova entrada `tester` depois de `student`, com label "Testador", a descrição "Conta de teste: define o próprio XP, nível, conquistas e certificados de demonstração. Nada disso tem validade." e chip âmbar.
- `updateUserRoleFn`: incluir `"tester"` no `z.enum` e `tester: "Testador"` em `roleLabels`.
- As duas cascatas de `primaryRole` (linhas ~360 e ~461) passam a chamar `primaryRole(...)`.
- `usuarios.index.tsx`: `case "tester"` no `getRoleBadge`, com chip âmbar "Testador", e `<option value="tester">Testadores</option>` no filtro.

- [ ] **Step 2: Verificar**

Run: `npx tsc --noEmit -p .`, `npx vitest run`, `npx eslint src/components/admin src/lib/admin-users.functions.ts src/routes/_authenticated/admin/usuarios.index.tsx`
Expected: nenhum erro novo; testes passando.

- [ ] **Step 3: Commit**

```bash
git add src/components/admin/ChangeRoleModal.tsx src/lib/admin-users.functions.ts src/routes/_authenticated/admin/usuarios.index.tsx
git commit -m "feat(testador): Super Admin atribui o cargo Testador"
```
