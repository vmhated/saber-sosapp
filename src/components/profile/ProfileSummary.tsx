import { formatDuration } from "@/lib/platform";

interface ProfileSummaryProps {
  modulesDone: number;
  modulesTotal: number;
  lessonsDone: number;
  lessonsTotal: number;
  /** null when the student has not taken any final quiz yet. */
  averageScore: number | null;
  studySeconds: number;
}

/** The four numbers a student checks first, in one strip instead of four cards. */
export function ProfileSummary({
  modulesDone,
  modulesTotal,
  lessonsDone,
  lessonsTotal,
  averageScore,
  studySeconds,
}: ProfileSummaryProps) {
  const items = [
    { label: "Módulos concluídos", value: modulesDone, of: modulesTotal },
    { label: "Aulas concluídas", value: lessonsDone, of: lessonsTotal },
    {
      label: "Média nos simulados",
      value: averageScore === null ? "—" : `${averageScore}%`,
    },
    { label: "Tempo de estudo", value: formatDuration(studySeconds) },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse gap-1 bg-background p-4 sm:p-5">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="text-2xl font-bold tracking-tight tabular-nums">
            {item.value}
            {"of" in item && (
              <span className="text-base font-medium text-muted-foreground"> de {item.of}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
