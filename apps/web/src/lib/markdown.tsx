import { Fragment, type ReactNode } from "react";

/**
 * A small, safe Markdown subset for the Journal: ## and ### headings, paragraphs, - lists,
 * > quotes, **bold**, *italic* and [links](https://…). It builds React elements, never HTML,
 * so text typed in the dashboard cannot inject markup.
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4] && m[5]) {
      const href = m[5];
      const safe = /^(https?:\/\/|\/|mailto:)/.test(href) ? href : "#";
      out.push(
        <a key={k} href={safe} className="underline decoration-gold underline-offset-4 hover:text-gold" {...(safe.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {m[4]}
        </a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const k = `b${i}`;
        if (b.startsWith("### ")) return <h3 key={k} className="mt-10 font-display text-2xl leading-snug">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k} className="mt-14 font-display text-3xl leading-tight md:text-4xl">{inline(b.slice(3), k)}</h2>;
        if (b.startsWith("> ")) return <blockquote key={k} className="my-10 border-l-2 border-gold pl-6 font-display text-2xl leading-snug italic">{inline(b.replace(/^> ?/gm, ""), k)}</blockquote>;
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*] /.test(l)))
          return (
            <ul key={k} className="mt-6 space-y-2 pl-5 [list-style:'—_']">
              {lines.map((l, j) => <li key={j} className="pl-2">{inline(l.slice(2), `${k}-${j}`)}</li>)}
            </ul>
          );
        return (
          <p key={k} className="mt-6">
            {lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${k}-${j}`)}</Fragment>)}
          </p>
        );
      })}
    </div>
  );
}
