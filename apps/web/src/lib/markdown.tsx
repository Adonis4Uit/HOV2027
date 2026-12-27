/* eslint-disable @next/next/no-img-element */
import { Fragment, type ReactNode } from "react";
import { Sense, SenseScope } from "@/components/ui/Sense";
import { Link } from "@/i18n/navigation";

/**
 * A small, safe Markdown subset for the Journal and text pages. It builds React elements,
 * never HTML, so text typed in the dashboard cannot inject markup.
 *
 *   ## Heading            ### Subheading           > Quote          - list item
 *   **bold**  *italic*    [link](https://…)       ---  (divider)
 *   ^ Opening paragraph, set large
 *   ![caption](https://…image)               one image, full width
 *   ![caption](https://…image "wide")        wider than the text column
 *   two or more image lines in one block     a gallery
 */
function inline(text: string, key: string, sense?: boolean): ReactNode[] {
  const out: ReactNode[] = [], plain = (s: string, k: number) => (sense ? <Sense key={`${key}s${k}`}>{s}</Sense> : s);
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(plain(text.slice(last, m.index), last));
    const k = `${key}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4] && m[5]) {
      const href = m[5];
      const safe = /^(https?:\/\/|\/|mailto:)/.test(href) ? href : "#";
      const cls = "underline decoration-gold underline-offset-4 hover:text-gold";
      // A page of the house keeps the language of the reader; files and services have no language.
      if (safe.startsWith("/") && !/^\/(\/|(api|files|gen|feeds|pl|en|it)(\/|$))/.test(safe)) { out.push(<Link key={k} href={safe} className={cls}>{m[4]}</Link>); last = m.index + m[0].length; continue; }
      out.push(
        <a key={k} href={safe} className={cls} {...(safe.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {m[4]}
        </a>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(plain(text.slice(last), last));
  return out;
}

const IMG = /^!\[([^\]]*)\]\((\S+?)(?:\s+"(wide|full)")?\)$/;
const safeSrc = (src: string) => (/^(https:\/\/|\/media\/)/.test(src) ? src : null);

function Figure({ alt, src, size, k }: { alt: string; src: string; size?: string; k: string }) {
  return (
    <figure key={k} className={size === "wide" || size === "full" ? "-mx-6 my-12 md:-mx-24 lg:-mx-40" : "my-10"} data-reveal="rise">
      <img src={src} alt={alt} loading="lazy" className="w-full object-cover" />
      {alt && <figcaption className="mt-3 text-center font-mono text-[10px] tracking-[0.2em] text-muted uppercase">{alt}</figcaption>}
    </figure>
  );
}

export function Markdown({ source, className, sense }: { source: string; className?: string; /** Words with a page of hers become links (G48). */ sense?: boolean }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const body = (
    <div className={className}>
      {blocks.map((b, i) => {
        const k = `b${i}`;
        const lines = b.split("\n").map((l) => l.trim());
        if (b === "---") return <hr key={k} className="mx-auto my-14 w-24 border-gold" />;
        if (lines.every((l) => IMG.test(l))) {
          const imgs = lines.map((l) => IMG.exec(l)!).map((m) => ({ alt: m[1] ?? "", src: safeSrc(m[2]!), size: m[3] })).filter((x) => x.src);
          if (imgs.length === 1) return <Figure key={k} k={k} alt={imgs[0]!.alt} src={imgs[0]!.src!} size={imgs[0]!.size} />;
          return (
            <div key={k} className={`-mx-6 my-12 grid gap-3 md:-mx-16 ${imgs.length === 2 ? "grid-cols-2" : "grid-cols-2 md:grid-cols-3"}`} data-stagger>
              {imgs.map((x, j) => (
                <figure key={j}>
                  <img src={x.src!} alt={x.alt} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                  {x.alt && <figcaption className="mt-2 font-mono text-[9px] tracking-[0.2em] text-muted uppercase">{x.alt}</figcaption>}
                </figure>
              ))}
            </div>
          );
        }
        if (b.startsWith("^ ")) return <p key={k} className="mt-6 font-display text-[1.45em] leading-snug">{inline(b.slice(2), k, sense)}</p>;
        if (b.startsWith("### ")) return <h3 key={k} className="mt-10 font-display text-2xl leading-snug">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k} id={headingId(b.slice(3))} className="mt-14 scroll-mt-28 font-display text-3xl leading-tight md:text-4xl">{inline(b.slice(3), k)}</h2>;
        if (b.startsWith("> ")) return <blockquote key={k} className="my-10 border-l-2 border-gold pl-6 font-display text-2xl leading-snug italic">{inline(b.replace(/^> ?/gm, ""), k)}</blockquote>;
        if (lines.every((l) => /^[-*] /.test(l)))
          return (
            <ul key={k} className="mt-6 space-y-2 pl-5 [list-style:'—_']">
              {lines.map((l, j) => <li key={j} className="pl-2">{inline(l.slice(2), `${k}-${j}`, sense)}</li>)}
            </ul>
          );
        if (lines.every((l) => /^\d+\. /.test(l)))
          return (
            <ol key={k} start={Number(/^\d+/.exec(lines[0]!)?.[0] ?? 1)} className="mt-6 list-decimal space-y-2 pl-6 marker:font-mono marker:text-gold">
              {lines.map((l, j) => <li key={j} className="pl-2">{inline(l.replace(/^\d+\. /, ""), `${k}-${j}`, sense)}</li>)}
            </ol>
          );
        return (
          <p key={k} className="mt-6">
            {lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${k}-${j}`, sense)}</Fragment>)}
          </p>
        );
      })}
    </div>
  );
  return sense ? <SenseScope>{body}</SenseScope> : body;
}

/** Words and minutes, for the editor and article headers. */
export function readingStats(source: string) {
  const words = source.replace(/!\[[^\]]*\]\([^)]*\)/g, "").split(/\s+/).filter((w) => /\w/.test(w)).length;
  return { words, minutes: Math.max(1, Math.round(words / 220)) };
}

/** Anchor id of a "## heading", shared with the article's table of contents. */
export function headingId(text: string) {
  return (
    "h-" +
    text
      .toLowerCase()
      .replace(/[*_`[\]()]/g, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ł/g, "l")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
  );
}
