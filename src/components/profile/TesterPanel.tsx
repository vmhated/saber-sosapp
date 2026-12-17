import { useEffect, useState } from "react";
import { ChevronDown, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LEVEL_THRESHOLDS, levelFromXp, xpForLevel, type AchievementKey } from "@/lib/gamification";

export interface TesterModeValues {
  xp: number;
  achievementKeys: AchievementKey[];
  moduleIds: string[];
  includeFinal: boolean;
}

interface TesterPanelProps {
  initial: TesterModeValues;
  achievements: { key: AchievementKey; title: string }[];
  modules: { id: string; title: string; hasRealCertificate: boolean }[];
  hasRealFinal: boolean;
  onApply: (values: TesterModeValues) => Promise<void>;
  onReset: () => Promise<void>;
}

const LEVELS = LEVEL_THRESHOLDS.map((xp) => levelFromXp(xp));

/** Whatever was typed, as a whole number of XP that is never negative. */
function toXp(value: string): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

const checkboxClass = "size-4 shrink-0 accent-primary disabled:opacity-50";

/** Test mode of the Tester role: what their own profile shows instead of the real progress. */
export function TesterPanel({
  initial,
  achievements,
  modules,
  hasRealFinal,
  onApply,
  onReset,
}: TesterPanelProps) {
  const [xpText, setXpText] = useState(String(initial.xp));
  const [achievementKeys, setAchievementKeys] = useState(initial.achievementKeys);
  const [moduleIds, setModuleIds] = useState(initial.moduleIds);
  const [includeFinal, setIncludeFinal] = useState(initial.includeFinal);
  const [busy, setBusy] = useState<"apply" | "reset" | null>(null);

  // Back in step with what is saved whenever it changes (after applying or restoring).
  const initialKey = JSON.stringify(initial);
  useEffect(() => {
    setXpText(String(initial.xp));
    setAchievementKeys(initial.achievementKeys);
    setModuleIds(initial.moduleIds);
    setIncludeFinal(initial.includeFinal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey]);

  const level = levelFromXp(toXp(xpText));

  const run = async (kind: "apply" | "reset") => {
    setBusy(kind);
    try {
      if (kind === "apply") {
        await onApply({
          xp: toXp(xpText),
          achievementKeys,
          moduleIds: moduleIds.filter(
            (id) => !modules.find((m) => m.id === id)?.hasRealCertificate,
          ),
          includeFinal: includeFinal && !hasRealFinal,
        });
      } else {
        await onReset();
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <details className="group rounded-2xl border border-amber-500/30 bg-amber-500/5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
        <FlaskConical className="size-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
        <span className="flex-1 font-semibold">Modo de teste</span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>

      {/* noValidate: o XP digitado é corrigido para inteiro ≥ 0 em vez de travar o envio. */}
      <form
        noValidate
        className="space-y-6 border-t border-amber-500/20 px-4 pb-5 pt-4 sm:px-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run("apply");
        }}
      >
        <p className="text-sm text-muted-foreground">
          Só você vê estes ajustes. Os certificados criados aqui saem como demonstração e não têm
          validade.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="tester-level" className="text-sm font-medium">
              Nível
            </label>
            <select
              id="tester-level"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={level.level}
              onChange={(e) => setXpText(String(xpForLevel(Number(e.target.value))))}
            >
              {LEVELS.map((l) => (
                <option key={l.level} value={l.level}>
                  {l.level} · {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="tester-xp" className="text-sm font-medium">
              XP
            </label>
            <input
              id="tester-xp"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
              value={xpText}
              onChange={(e) => setXpText(e.target.value)}
            />
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Conquistas</legend>
          {achievements.map((a) => (
            <label key={a.key} className="flex min-h-9 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className={checkboxClass}
                checked={achievementKeys.includes(a.key)}
                onChange={() => setAchievementKeys((keys) => toggle(keys, a.key))}
              />
              {a.title}
            </label>
          ))}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Certificados</legend>
          {modules.map((m) => (
            <label key={m.id} className="flex min-h-9 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className={checkboxClass}
                disabled={m.hasRealCertificate}
                checked={!m.hasRealCertificate && moduleIds.includes(m.id)}
                onChange={() => setModuleIds((ids) => toggle(ids, m.id))}
              />
              <span className={m.hasRealCertificate ? "text-muted-foreground" : undefined}>
                {m.title}
                {m.hasRealCertificate && " · Já emitido"}
              </span>
            </label>
          ))}
          <label className="flex min-h-9 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className={checkboxClass}
              disabled={hasRealFinal}
              checked={!hasRealFinal && includeFinal}
              onChange={() => setIncludeFinal((v) => !v)}
            />
            <span className={hasRealFinal ? "text-muted-foreground" : undefined}>
              Formação completa
              {hasRealFinal && " · Já emitido"}
            </span>
          </label>
        </fieldset>

        <div className="flex flex-col-reverse gap-3 border-t border-amber-500/20 pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={busy !== null}
            loading={busy === "reset"}
            loadingText="Restaurando..."
            onClick={() => void run("reset")}
          >
            Restaurar progresso real
          </Button>
          <Button
            type="submit"
            disabled={busy !== null}
            loading={busy === "apply"}
            loadingText="Aplicando..."
          >
            Aplicar
          </Button>
        </div>
      </form>
    </details>
  );
}
