"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ADMIN_TOOLS } from "@/lib/admin-index";
import { FEATURE_DEFS } from "@/lib/features";

type Hit = { kind: "section" | "tool" | "switch" | "piece" | "person" | "order" | "article" | "site"; title: string; sub?: string; href: string; icon: IconName; external?: boolean; info?: string };
const T = {
  pl: { ph: "Szukaj sekcji, narzędzi, ustawień, rzeczy, osób, zamówień…", info: "Co to jest", ex: "Spróbuj: klucze, PDF, serwis, paszport, terminal", open: "Szukaj (Ctrl K)", none: "Brak wyników", kinds: { tool: "Narzędzie", switch: "Przełącznik", section: "Panel", piece: "Rzecz", person: "Osoba", order: "Zamówienie", article: "Artykuł", site: "Strona" }, hint: "↑↓ wybierz · Enter otwórz · Esc zamknij" },
  en: { ph: "Search sections, tools, settings, pieces, people, orders…", info: "What it is", ex: "Try: keys, PDF, maintenance, passport, terminal", open: "Search (Ctrl K)", none: "No results", kinds: { tool: "Tool", switch: "Switch", section: "Panel", piece: "Piece", person: "Person", order: "Order", article: "Article", site: "Page" }, hint: "↑↓ choose · Enter open · Esc close" },
  it: { ph: "Cerca sezioni, strumenti, impostazioni, capi, persone, ordini…", info: "Cos'è", ex: "Prova: chiavi, PDF, manutenzione, passaporto, terminale", open: "Cerca (Ctrl K)", none: "Nessun risultato", kinds: { tool: "Strumento", switch: "Interruttore", section: "Pannello", piece: "Capo", person: "Persona", order: "Ordine", article: "Articolo", site: "Pagina" }, hint: "↑↓ scegli · Invio apri · Esc chiudi" },
};
const PUBLIC: [string, string][] = [["/", "Home"], ["/shop", "Shop"], ["/journal", "Journal"], ["/zine", "Zine"], ["/help", "Help"], ["/salon", "Salon"], ["/venus", "Venus"], ["/matrix", "Matrix"], ["/tarot", "Tarot"], ["/readings", "Readings"], ["/hovapp", "HOV APP"]];

/** Ctrl/⌘ K anywhere in the admin: jump to any section, piece, person, order or article. */
export function AdminCommand({ sections, nav, icons, lang, dark, compact, keys = true, onOpen }: { sections: string[]; nav: Record<string, string>; icons: Record<string, IconName>; lang: string; dark?: boolean; /** Called when the search opens (the phone menu closes itself). */ onOpen?: () => void; /** A round icon (next to the bell). */ compact?: boolean; /** Ctrl/⌘ K opens this one (only one per page). */ keys?: boolean }) {
  const t = T[lang as keyof typeof T] ?? T.en;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [db, setDb] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const [infoOf, setInfoOf] = useState<string | null>(null);
  useEffect(() => {
    if (!keys) return;
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [keys]);
  useEffect(() => {
    if (open) {
      setQ("");
      setDb([]);
      setSel(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);
  const can = (s: string) => sections.includes(s);
  useEffect(() => {
    const s = q.trim();
    if (s.length < 2) return setDb([]);
    const id = setTimeout(async () => {
      const sb = supabaseBrowser();
      const like = `%${s.replace(/[%_,()]/g, " ")}%`;
      const out: Hit[] = [];
      const jobs: PromiseLike<unknown>[] = [];
      if (can("products"))
        jobs.push(sb.from("products").select("id, title, slug, year, status").or(`title.ilike.${like},slug.ilike.${like},maker.ilike.${like}`).limit(6).then(({ data }) => data?.forEach((p) => out.push({ kind: "piece", title: p.title, sub: `${p.year ?? ""} · ${p.status}`, href: `/admin/products/${p.id}`, icon: "shop" }))));
      if (can("users"))
        jobs.push(sb.from("profiles").select("id, full_name, email, role").or(`full_name.ilike.${like},email.ilike.${like}`).limit(6).then(({ data }) => data?.forEach((p) => out.push({ kind: "person", title: p.full_name || p.email || "—", sub: `${p.email ?? ""} · ${p.role}`, href: `/admin/users/${p.id}`, icon: "users" }))));
      if (can("orders")) {
        const n = Number(s.replace(/\D/g, ""));
        jobs.push(
          (n ? sb.from("orders").select("id, number, email, total, status").eq("number", n).limit(6) : sb.from("orders").select("id, number, email, total, status").ilike("email", like).order("created_at", { ascending: false }).limit(6)).then(({ data }) =>
            data?.forEach((o) => out.push({ kind: "order", title: `#${o.number} · ${o.email ?? ""}`, sub: `${o.total} · ${o.status}`, href: `/admin/orders/${o.id}`, icon: "orders" })),
          ),
        );
      }
      if (can("journal"))
        jobs.push(sb.from("articles").select("id, slug, title").or(`slug.ilike.${like},title->>pl.ilike.${like},title->>en.ilike.${like},title->>it.ilike.${like}`).limit(5).then(({ data }) => data?.forEach((a) => out.push({ kind: "article", title: (a.title as Record<string, string>)?.[lang] || (a.title as Record<string, string>)?.en || a.slug, sub: a.slug, href: `/admin/journal/${a.id}`, icon: "journal" }))));
      await Promise.allSettled(jobs);
      setDb(out);
    }, 220);
    return () => clearTimeout(id);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    const sec: Hit[] = sections
      .filter((x) => !s || `${nav[x] ?? x} ${x}`.toLowerCase().includes(s))
      .map((x) => ({ kind: "section", title: nav[x] ?? x, href: x === "overview" ? "/admin" : x === "aistudio" ? "/aistudio" : `/admin/${x}`, icon: icons[x] ?? "star" }));
    const site: Hit[] = s ? PUBLIC.filter(([h, n]) => `${n} ${h}`.toLowerCase().includes(s)).map(([h, n]) => ({ kind: "site", title: n, sub: h, href: `/${lang}${h === "/" ? "" : h}`, icon: "external", external: true })) : [];
    const L = (["pl", "en", "it"].includes(lang) ? lang : "en") as "pl" | "en" | "it";
    const words = s.split(/\s+/).filter(Boolean);
    const match = (hay: string) => words.every((w) => hay.includes(w));
    // Tools and tabs (lib/admin-index.ts), only of the sections this person may open; the path is shown as «A › B».
    const tools: Hit[] = s ? ADMIN_TOOLS.filter((x) => can(x.sec) && match(`${x.title.pl} ${x.title.en} ${x.title.it} ${x.info[L]} ${x.crumb.map((c) => c[L]).join(" ")} ${x.kw ?? ""}`.toLowerCase())).map((x) => ({ kind: "tool", title: x.title[L], sub: ["Admin", ...x.crumb.map((c) => c[L])].join(" › "), href: x.href, icon: x.icon, info: x.info[L] })) : [];
    // Every feature switch (Admin › Extras › Switches), opened on that switch.
    const sw: Hit[] = s && can("options") ? FEATURE_DEFS.filter((d) => match(`${d.label.pl} ${d.label.en} ${d.label.it} ${d.hint[L]} ${d.key}`.toLowerCase())).slice(0, 8).map((d) => ({ kind: "switch", title: d.label[L], sub: ["Admin", nav.options ?? "Options", L === "pl" ? "Przełączniki" : L === "it" ? "Interruttori" : "Switches"].join(" › "), href: `/admin/options#f-${d.key}`, icon: "settings", info: d.hint[L] })) : [];
    // Last line: the same words in every text of the site, dashboard, contents and reports.
    const texts: Hit[] = s.length > 1 && can("content") ? [{ kind: "tool", title: ({ it: `Cerca «${q.trim()}» in tutti i testi`, en: `Search “${q.trim()}” in all the texts`, pl: `Szukaj „${q.trim()}” we wszystkich tekstach` } as Record<string, string>)[L]!, href: `/admin/content?tab=search&q=${encodeURIComponent(q.trim())}`, icon: "search" }] : [];
    return [...sec.slice(0, s ? 6 : 40), ...tools.slice(0, 12), ...sw, ...db, ...site, ...texts];
  }, [q, db, sections, nav, icons, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (h?: Hit) => {
    if (!h) return;
    setOpen(false);
    if (h.external) window.open(h.href, "_blank");
    else if (h.href.includes("#")) window.location.assign(`/${lang}${h.href}`); // a hash: a real load, so the page can scroll to it
    else router.push(h.href);
  };
  return (
    <>
      {compact ? (
        <button type="button" onClick={() => { setOpen(true); onOpen?.(); }} aria-label={t.open} title={t.open} className={cn("flex h-9 w-9 items-center justify-center rounded-full border", dark ? "border-white/15 text-white/70 hover:bg-white/10" : "border-black/10 text-black/60 hover:bg-black/5 dark:border-white/15 dark:text-white/70")}>
          <Icon name="search" className="h-4 w-4" />
        </button>
      ) : (
      <button type="button" onClick={() => setOpen(true)} className={cn("flex h-10 w-full max-w-md items-center gap-2 rounded-full border px-4 text-left text-xs", dark ? "border-white/10 bg-white/5 text-white/55 hover:bg-white/10" : "border-black/10 bg-white text-black/55 hover:border-black/25 dark:border-white/10 dark:bg-white/5 dark:text-white/55")}>
        <Icon name="search" className="h-4 w-4" />
        <span className="flex-1 truncate">{t.open.split(" (")[0]}<span className="hidden [@media(hover:hover)]:inline"> (Ctrl K)</span></span>
      </button>
      )}
      {/* On the page itself (not inside the menu that opened it): the whole screen on a phone, a window on a computer. */}
      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/50 sm:p-4 sm:pt-[12vh]" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label={t.open} className="flex h-dvh w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-w-xl sm:rounded-2xl text-[#17151A] shadow-2xl dark:bg-[#18161B] dark:text-[#EDE8E0]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-black/10 px-4 dark:border-white/10">
              <Icon name="search" className="h-5 w-5 opacity-50" />
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((v) => Math.min(v + 1, hits.length - 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((v) => Math.max(v - 1, 0));
                  }
                  if (e.key === "Enter") go(hits[sel]);
                }}
                placeholder={t.ph}
                className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none"
              />
              <button type="button" onClick={() => setOpen(false)} aria-label="✕" className="-mr-2 grid h-11 w-11 shrink-0 place-items-center text-lg opacity-60 sm:hidden">✕</button>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto p-2 sm:max-h-[60vh]">
              {hits.map((h, i) => (
                <li key={h.kind + h.href}>
                  <div className={cn("flex items-stretch rounded-lg", i === sel && "bg-[#7A1E4E]/10")} onMouseEnter={() => setSel(i)}>
                    <button type="button" onClick={() => go(h)} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                      <Icon name={h.icon} className="h-4 w-4 shrink-0 opacity-60" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{h.title}</span>
                        {h.sub && <span className="block truncate text-xs opacity-50">{h.sub}</span>}
                      </span>
                      <span className="text-[10px] tracking-[0.14em] uppercase opacity-40">{t.kinds[h.kind]}</span>
                    </button>
                    {h.info && (
                      <button type="button" aria-label={t.info} title={t.info} aria-expanded={infoOf === h.href} onClick={() => setInfoOf(infoOf === h.href ? null : h.href)} className={cn("my-2 mr-2 flex w-8 shrink-0 items-center justify-center rounded-full border text-xs italic", infoOf === h.href ? "border-[#7A1E4E] bg-[#7A1E4E] text-white" : "border-black/15 opacity-60 dark:border-white/20")}>i</button>
                    )}
                  </div>
                  {h.info && infoOf === h.href && <p className="mx-3 mb-2 rounded-lg bg-black/[0.04] px-3 py-2 text-xs leading-relaxed dark:bg-white/5">{h.info}</p>}
                </li>
              ))}
              {!hits.length && <li className="px-3 py-6 text-center text-sm opacity-50">{t.none}</li>}
              {!q.trim() && <li className="px-3 pt-2 pb-1 text-[11px] opacity-50">{t.ex}</li>}
            </ul>
            <p className="hidden border-t border-black/10 px-4 py-2 text-[11px] sm:block opacity-50 dark:border-white/10">{t.hint}</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
