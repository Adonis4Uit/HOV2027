"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Hit = { kind: "section" | "piece" | "person" | "order" | "article" | "site"; title: string; sub?: string; href: string; icon: IconName; external?: boolean };
const T = {
  pl: { ph: "Szukaj sekcji, rzeczy, osób, zamówień, artykułów…", open: "Szukaj (Ctrl K)", none: "Brak wyników", kinds: { section: "Panel", piece: "Rzecz", person: "Osoba", order: "Zamówienie", article: "Artykuł", site: "Strona" }, hint: "↑↓ wybierz · Enter otwórz · Esc zamknij" },
  en: { ph: "Search sections, pieces, people, orders, articles…", open: "Search (Ctrl K)", none: "No results", kinds: { section: "Panel", piece: "Piece", person: "Person", order: "Order", article: "Article", site: "Page" }, hint: "↑↓ choose · Enter open · Esc close" },
  it: { ph: "Cerca sezioni, capi, persone, ordini, articoli…", open: "Cerca (Ctrl K)", none: "Nessun risultato", kinds: { section: "Pannello", piece: "Capo", person: "Persona", order: "Ordine", article: "Articolo", site: "Pagina" }, hint: "↑↓ scegli · Invio apri · Esc chiudi" },
};
const PUBLIC: [string, string][] = [["/", "Home"], ["/shop", "Shop"], ["/journal", "Journal"], ["/zine", "Zine"], ["/help", "Help"], ["/salon", "Salon"], ["/venus", "Venus"], ["/matrix", "Matrix"], ["/tarot", "Tarot"], ["/readings", "Readings"], ["/hovapp", "HOV APP"]];

/** Ctrl/⌘ K anywhere in the admin: jump to any section, piece, person, order or article. */
export function AdminCommand({ sections, nav, icons, lang, dark }: { sections: string[]; nav: Record<string, string>; icons: Record<string, IconName>; lang: string; dark?: boolean }) {
  const t = T[lang as keyof typeof T] ?? T.en;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [db, setDb] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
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
    return [...sec.slice(0, s ? 8 : 40), ...db, ...site];
  }, [q, db, sections, nav, icons, lang]);
  const go = (h?: Hit) => {
    if (!h) return;
    setOpen(false);
    if (h.external) window.open(h.href, "_blank");
    else router.push(h.href);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex h-10 w-full max-w-md items-center gap-2 rounded-full border px-4 text-left text-xs", dark ? "border-white/10 bg-white/5 text-white/55 hover:bg-white/10" : "border-black/10 bg-white text-black/55 hover:border-black/25 dark:border-white/10 dark:bg-white/5 dark:text-white/55")}>
        <Icon name="search" className="h-4 w-4" />
        <span className="flex-1 truncate">{t.open}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white text-[#17151A] shadow-2xl dark:bg-[#18161B] dark:text-[#EDE8E0]" onClick={(e) => e.stopPropagation()}>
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
                className="h-14 flex-1 bg-transparent text-base outline-none"
              />
            </div>
            <ul className="max-h-[60vh] overflow-y-auto p-2">
              {hits.map((h, i) => (
                <li key={h.kind + h.href}>
                  <button type="button" onMouseEnter={() => setSel(i)} onClick={() => go(h)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === sel && "bg-[#7A1E4E]/10")}>
                    <Icon name={h.icon} className="h-4 w-4 shrink-0 opacity-60" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{h.title}</span>
                      {h.sub && <span className="block truncate text-xs opacity-50">{h.sub}</span>}
                    </span>
                    <span className="text-[10px] tracking-[0.14em] uppercase opacity-40">{t.kinds[h.kind]}</span>
                  </button>
                </li>
              ))}
              {!hits.length && <li className="px-3 py-6 text-center text-sm opacity-50">{t.none}</li>}
            </ul>
            <p className="border-t border-black/10 px-4 py-2 text-[11px] opacity-50 dark:border-white/10">{t.hint}</p>
          </div>
        </div>
      )}
    </>
  );
}
