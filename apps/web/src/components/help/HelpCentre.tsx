"use client";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { finder, findParts } from "@/lib/find";

export type HelpView = { id: string; icon: string; title: string; items: { id: string; q: string; a: string }[] };
type Labels = { search: string; all: string; empty: string; helpful: string; yes: string; no: string; thanks: string; copy: string; copied: string; results: string };

/** Search, groups and answers that open one by one; a link to any answer (#id) opens it. */
export function HelpCentre({ cats, labels }: { cats: HelpView[]; labels: Labels }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [vote, setVote] = useState<Record<string, 1 | -1>>({});
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h) {
      setOpen(h);
      setTimeout(() => document.getElementById(`q-${h}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
    }
    try {
      setVote(JSON.parse(localStorage.getItem("hov.help.votes") || "{}"));
    } catch {}
  }, []);
  const hit = useMemo(() => finder(q), [q]);
  const shown = useMemo(() => {
    const list = cats.filter((c) => !cat || c.id === cat);
    if (!hit) return list;
    // First the questions that hold the words, then the answers, then the rest of a group whose name holds them.
    const rank = (it: HelpView["items"][number], c: HelpView) => (hit(it.q) ? 0 : hit(`${it.q} ${it.a}`) ? 1 : hit(`${it.q} ${it.a} ${c.title}`) ? 2 : 9);
    return list
      .map((c) => ({ ...c, items: c.items.map((it) => ({ it, r: rank(it, c) })).filter((x) => x.r < 9).sort((x, y) => x.r - y.r) }))
      .filter((c) => c.items.length)
      .sort((x, y) => x.items[0]!.r - y.items[0]!.r)
      .map((c) => ({ ...c, items: c.items.map((x) => x.it) }));
  }, [cats, cat, hit]);
  const count = shown.reduce((n, c) => n + c.items.length, 0);
  const rate = (id: string, v: 1 | -1) => {
    const next = { ...vote, [id]: v };
    setVote(next);
    try {
      localStorage.setItem("hov.help.votes", JSON.stringify(next));
    } catch {}
  };
  const share = async (id: string) => {
    const url = `${location.origin}${location.pathname}#${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      setTimeout(() => setCopied(null), 1800);
    } catch {}
  };
  const mark = (text: string) => (hit ? findParts(text, q).map(([p, on], i) => (on ? <mark key={i} className="rounded bg-[#C9A35C]/35 px-0.5 text-inherit">{p}</mark> : p)) : text);
  return (
    <div>
      <div className="relative mx-auto max-w-2xl">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-5 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={labels.search}
          className="h-14 w-full rounded-full border border-current/15 bg-transparent pr-5 pl-13 text-base outline-none focus:border-[#C9A35C]"
        />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setCat(null)} className={cn("h-10 rounded-full border px-4 text-xs tracking-[0.12em] uppercase transition", !cat ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/15 hover:border-current/40")}>{labels.all}</button>
        {cats.map((c) => (
          <button key={c.id} type="button" onClick={() => setCat(cat === c.id ? null : c.id)} className={cn("flex h-10 items-center gap-2 rounded-full border px-4 text-xs tracking-[0.12em] uppercase transition", cat === c.id ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/15 hover:border-current/40")}>
            <Icon name={c.icon as IconName} className="h-4 w-4" />
            {c.title}
          </button>
        ))}
      </div>
      {hit && <p className="mt-6 text-center text-sm text-muted">{labels.results.replace("{n}", String(count))}</p>}
      {!count && <p className="mt-10 text-center text-muted">{labels.empty}</p>}
      <div className="mx-auto mt-10 grid max-w-4xl gap-10">
        {shown.map((c) => (
          <section key={c.id}>
            <h2 className="mb-4 flex items-center gap-3 font-display text-2xl md:text-3xl">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C9A35C]/50 text-[#C9A35C]"><Icon name={c.icon as IconName} className="h-5 w-5" /></span>
              {c.title}
            </h2>
            <ul className="divide-y divide-current/10 border-y border-current/10">
              {c.items.map((it) => {
                const isOpen = open === it.id || !!hit;
                return (
                  <li key={it.id} id={`q-${it.id}`}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpen(open === it.id ? null : it.id)} className="flex w-full items-center justify-between gap-4 py-5 text-left">
                      <span className="text-base md:text-lg">{mark(it.q)}</span>
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/15 transition", isOpen && "rotate-45")}><Icon name="plus" className="h-3.5 w-3.5" /></span>
                    </button>
                    <div className={cn("grid transition-[grid-template-rows] duration-500", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <div className="overflow-hidden">
                        <p className="max-w-3xl pb-4 leading-relaxed whitespace-pre-line text-muted">{mark(it.a)}</p>
                        <div className="flex flex-wrap items-center gap-3 pb-5 text-xs text-muted">
                          {vote[it.id] ? (
                            <span>{labels.thanks}</span>
                          ) : (
                            <>
                              <span>{labels.helpful}</span>
                              <button type="button" onClick={() => rate(it.id, 1)} className="rounded-full border border-current/15 px-3 py-1 hover:border-current/40">{labels.yes}</button>
                              <button type="button" onClick={() => rate(it.id, -1)} className="rounded-full border border-current/15 px-3 py-1 hover:border-current/40">{labels.no}</button>
                            </>
                          )}
                          <button type="button" onClick={() => share(it.id)} className="ml-auto underline-offset-4 hover:underline">{copied === it.id ? labels.copied : labels.copy}</button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
