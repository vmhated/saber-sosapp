import { useState } from "react";
import { ChevronDown, MapPin, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { XP_RULES, type LevelInfo, type XpInput } from "@/lib/gamification";
import type { PlatformRole } from "@/lib/platform";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Administrador",
  moderator: "Moderador",
  editor: "Editor",
  tester: "Testador",
};

const xpFormat = new Intl.NumberFormat("pt-BR");

function memberSince(date?: string | null): string | null {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

interface ProfileIdentityProps {
  userId: string;
  name: string;
  avatarUrl: string | null;
  roles: PlatformRole[];
  city?: string | null;
  createdAt?: string | null;
  level: LevelInfo;
  xpTotal: number;
  xpInput: XpInput;
  /** XP chosen in the Tester's test mode, which the real breakdown would not explain. */
  xpOverridden?: boolean;
  onEdit: () => void;
}

export function ProfileIdentity({
  userId,
  name,
  avatarUrl,
  roles,
  city,
  createdAt,
  level,
  xpTotal,
  xpInput,
  xpOverridden = false,
  onEdit,
}: ProfileIdentityProps) {
  const [showXp, setShowXp] = useState(false);
  const staffRole = roles.find((r) => ROLE_LABELS[r]);
  const since = memberSince(createdAt);

  const xpLines = [
    { label: "aulas concluídas", count: xpInput.lessonsCompleted, each: XP_RULES.lesson },
    { label: "simulados aprovados", count: xpInput.quizzesPassed, each: XP_RULES.quizPassed },
    { label: "módulos completos", count: xpInput.modulesCompleted, each: XP_RULES.moduleCompleted },
  ];

  return (
    <section className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-8">
      <div className="shrink-0">
        <AvatarUpload userId={userId} currentAvatarUrl={avatarUrl} userName={name} />
      </div>

      <div className="w-full min-w-0 flex-1 space-y-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight break-words sm:text-4xl">
              {name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground sm:justify-start">
              <span>{staffRole ? ROLE_LABELS[staffRole] : "Aluno"}</span>
              {city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {city}, CE
                </span>
              )}
              {since && <span>Desde {since}</span>}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onEdit} className="shrink-0 rounded-full">
            <Pencil className="size-3.5" /> Editar perfil
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-base">
              <span className="font-bold">Nível {level.level}</span>
              <span className="ml-2 text-muted-foreground">{level.title}</span>
            </p>
            <p className="text-sm font-semibold tabular-nums">{xpFormat.format(xpTotal)} XP</p>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={level.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso no nível ${level.level}`}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
              style={{ width: `${level.progressPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>
              {level.nextThreshold === null
                ? "Você chegou ao nível máximo."
                : `Faltam ${xpFormat.format(level.xpToNext)} XP para o nível ${level.level + 1}.`}
            </span>
            {xpOverridden ? (
              <span className="inline-flex min-h-11 items-center font-medium text-amber-700 dark:text-amber-400">
                XP definido no modo de teste
              </span>
            ) : (
            <button
              type="button"
              onClick={() => setShowXp((v) => !v)}
              aria-expanded={showXp}
              aria-controls="xp-breakdown"
              className="inline-flex min-h-11 items-center gap-1 rounded-md font-medium text-foreground/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Como o XP é calculado
              <ChevronDown
                className={cn("size-4 transition-transform", showXp && "rotate-180")}
                aria-hidden
              />
            </button>
            )}
          </div>

          {showXp && !xpOverridden && (
            <dl
              id="xp-breakdown"
              className="divide-y divide-border rounded-xl border border-border text-sm"
            >
              {xpLines.map((line) => (
                <div
                  key={line.label}
                  className="flex items-center justify-between gap-4 px-4 py-2.5"
                >
                  <dt className="text-muted-foreground">
                    <span className="font-semibold text-foreground tabular-nums">{line.count}</span>{" "}
                    {line.label} × {line.each} XP
                  </dt>
                  <dd className="font-semibold tabular-nums">
                    {xpFormat.format(line.count * line.each)} XP
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
