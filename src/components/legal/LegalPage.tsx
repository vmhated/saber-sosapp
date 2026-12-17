import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** Date shown under the title; change it whenever the text of either page changes. */
export const LEGAL_UPDATED_AT = "17 de dezembro de 2026";

/** Shared layout for the Terms of Use and Privacy Policy pages: a summary, an index and the sections. */
export function LegalPage({
  title,
  description,
  sections,
}: {
  title: string;
  description: string;
  sections: LegalSection[];
}) {
  return (
    <AppShell>
      <div className="stack-page">
        <PageHeader
          title={title}
          description={description}
          eyebrow={
            <p className="text-sm text-muted-foreground">Última atualização: {LEGAL_UPDATED_AT}</p>
          }
        />

        <div className="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
          <nav aria-label="Nesta página" className="lg:sticky lg:top-24 lg:self-start">
            <p className="mb-2 text-sm font-bold text-foreground">Nesta página</p>
            <ol className="grid gap-1 text-sm">
              {sections.map((section, i) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-9 items-center rounded-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {i + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="max-w-3xl space-y-10 text-base leading-relaxed text-foreground/90">
            {sections.map((section, i) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-extrabold leading-tight text-foreground sm:text-2xl">
                  {i + 1}. {section.title}
                </h2>
                <div className="space-y-3 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {section.body}
                </div>
              </section>
            ))}

            <p className="border-t border-border pt-6 text-sm text-muted-foreground">
              Veja também:{" "}
              <Link to="/termos" className="font-semibold text-primary hover:underline">
                Termos de Uso
              </Link>{" "}
              e{" "}
              <Link to="/privacidade" className="font-semibold text-primary hover:underline">
                Política de Privacidade
              </Link>
              .
            </p>
          </article>
        </div>
      </div>
    </AppShell>
  );
}
