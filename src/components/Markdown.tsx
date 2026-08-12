import { useMemo } from "react";

/** Minimal, safe markdown renderer for lesson content (headings, lists, quotes, bold). */
export function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parse(source), [source]);
  return <div className="prose-lesson max-w-none text-[0.98rem] text-foreground">{blocks}</div>;
}

function inline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={`${key}-${i}`} className="rounded bg-muted px-1.5 py-0.5 text-sm">{part.slice(1, -1)}</code>;
    }
    return <span key={`${key}-${i}`}>{part}</span>;
  });
}

function parse(source: string) {
  const lines = source.replace(/\\n/g, "\n").split("\n");
  const out: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (!list) return;
    const items = list.items.map((item, i) => <li key={i}>{inline(item, `li-${out.length}-${i}`)}</li>);
    out.push(list.ordered ? <ol key={`l${out.length}`}>{items}</ol> : <ul key={`l${out.length}`}>{items}</ul>);
    list = null;
  };

  lines.forEach((raw, index) => {
    const line = raw.trimEnd();
    if (!line.trim()) return flush();
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
    if (bullet) {
      if (!list || list.ordered) { flush(); list = { ordered: false, items: [] }; }
      list.items.push(bullet[1]);
      return;
    }
    if (ordered) {
      if (!list || !list.ordered) { flush(); list = { ordered: true, items: [] }; }
      list.items.push(ordered[1]);
      return;
    }
    flush();
    if (line.startsWith("### ")) out.push(<h3 key={index}>{inline(line.slice(4), `h${index}`)}</h3>);
    else if (line.startsWith("## ")) out.push(<h2 key={index}>{inline(line.slice(3), `h${index}`)}</h2>);
    else if (line.startsWith("# ")) out.push(<h2 key={index}>{inline(line.slice(2), `h${index}`)}</h2>);
    else if (line.startsWith("> ")) out.push(<blockquote key={index}>{inline(line.slice(2), `q${index}`)}</blockquote>);
    else out.push(<p key={index}>{inline(line, `p${index}`)}</p>);
  });
  flush();
  return out;
}
