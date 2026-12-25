"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { saveMessage } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { btnGhost, btnPrimary, inputClass, textareaClass } from "./ui";

const LANGS = ["pl", "en", "it"] as const;
type L = (typeof LANGS)[number];
const LANG_UI = {
  pl: { label: "Języki do edycji", help: "Wybierz, w których językach chcesz widzieć i poprawiać teksty.", missing: "Tylko bez tłumaczenia w wybranych językach" },
  en: { label: "Languages to edit", help: "Choose the languages you want to see and edit.", missing: "Only texts not yet edited in the chosen languages" },
  it: { label: "Lingue da modificare", help: "Scegli in quali lingue vedere e correggere i testi.", missing: "Solo testi non ancora modificati nelle lingue scelte" },
} as const;
const NAMES: Record<L, string> = { pl: "Polski", en: "English", it: "Italiano" };
export type TextEntry = { key: string; base: Record<L, string>; edit: Partial<Record<L, string>> };

/** Every text of the site, searchable, editable in three languages over the original files. */
export function TextsEditor({ entries, d, lang, initialNs = "all", initialQ = "" }: { entries: TextEntry[]; d: AdminDict; lang: string; initialNs?: string; initialQ?: string }) {
  const t = d.content;
  const [q, setQ] = useState(initialQ);
  const [ns, setNs] = useState(initialNs);
  const [onlyEdited, setOnlyEdited] = useState(false);
  const [limit, setLimit] = useState(40);
  const [open, setOpen] = useState<string | null>(entries.some((e) => e.key === initialQ) ? initialQ : null);
  const [langs, setLangs] = useState<L[]>([...LANGS]);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const tl = LANG_UI[(lang in LANG_UI ? lang : "en") as L];
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem("hov.admin.langs") ?? "null") as L[] | null;
      if (Array.isArray(v) && v.length) setLangs(LANGS.filter((l) => v.includes(l)));
    } catch {}
  }, []);
  const toggleLang = (l: L) => {
    const next = langs.includes(l) ? langs.filter((x) => x !== l) : LANGS.filter((x) => x === l || langs.includes(x));
    if (!next.length) return;
    setLangs(next);
    try { localStorage.setItem("hov.admin.langs", JSON.stringify(next)); } catch {}
  };
  const spaces = useMemo(() => [...new Set(entries.map((e) => e.key.split(".")[0]!))], [entries]);
  const editedCount = entries.filter((e) => Object.values(e.edit).some(Boolean)).length;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (ns === "all" || e.key.startsWith(`${ns}.`)) &&
        (!onlyEdited || Object.values(e.edit).some(Boolean)) &&
        (!onlyMissing || langs.some((l) => !e.edit[l])) &&
        (!s || e.key.toLowerCase().includes(s) || langs.some((l) => (e.edit[l] ?? e.base[l] ?? "").toLowerCase().includes(s))),
    );
  }, [entries, q, ns, onlyEdited, onlyMissing, langs]);
  const pref = (lang as L) in { pl: 1, en: 1, it: 1 } ? (lang as L) : "en";
  const show = langs.includes(pref) ? pref : langs[0]!;

  return (
    <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-[calc(var(--admin-top,0px)+1.5rem)] lg:self-start">
        <select value={ns} onChange={(e) => { setNs(e.target.value); setLimit(40); }} className={cn(inputClass, "lg:hidden")} aria-label={t.section}>
          <option value="all">{d.common.all} ({entries.length})</option>
          {spaces.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <nav className="hidden max-h-[75vh] overflow-y-auto rounded-xl border border-black/[0.06] bg-white p-2 lg:block dark:border-white/10 dark:bg-white/[0.03]">
          {["all", ...spaces].map((s) => (
            <button key={s} type="button" onClick={() => { setNs(s); setLimit(40); }} className={cn("block w-full truncate rounded-md px-3 py-1.5 text-left text-sm", ns === s ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/65 hover:bg-black/5 dark:text-white/65")}>
              {s === "all" ? d.common.all : s}
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(40); }} placeholder={t.search} className={cn(inputClass, "pl-9")} />
          </div>
          <label className="flex items-center gap-2 text-sm whitespace-nowrap">
            <input type="checkbox" checked={onlyEdited} onChange={(e) => setOnlyEdited(e.target.checked)} className="h-4 w-4 accent-[#B08D57]" /> {t.onlyEdited} ({editedCount})
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-black/[0.06] bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.12em] text-black/55 uppercase dark:text-white/55">{tl.label}</p>
            <p className="text-xs text-black/45 dark:text-white/45">{tl.help}</p>
          </div>
          <div className="flex gap-1.5">
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={langs.includes(l)} onClick={() => toggleLang(l)} className={cn("flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition", langs.includes(l) ? "border-[#B08D57] bg-[#B08D57]/15 font-medium" : "border-black/10 text-black/45 dark:border-white/15 dark:text-white/45")}>
                <span className="text-[10px] font-semibold tracking-wider uppercase">{l}</span>
                <span className="hidden sm:inline">{NAMES[l]}</span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="h-4 w-4 accent-[#B08D57]" /> {tl.missing}
          </label>
        </div>
        <p className="text-xs text-black/45 dark:text-white/45">{t.showing} {Math.min(limit, list.length)} {t.of} {list.length} · {t.placeholders}</p>

        <ul className="divide-y divide-black/5 overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
          {list.slice(0, limit).map((e) => (
            <Entry key={e.key} e={e} show={show} langs={langs} open={open === e.key} onToggle={() => setOpen(open === e.key ? null : e.key)} d={d} />
          ))}
        </ul>
        {list.length > limit && <button type="button" onClick={() => setLimit(limit + 60)} className={btnGhost}>{t.more}</button>}
      </div>
    </div>
  );
}

function Entry({ e, show, langs, open, onToggle, d }: { e: TextEntry; show: L; langs: L[]; open: boolean; onToggle: () => void; d: AdminDict }) {
  const t = d.content;
  const router = useRouter();
  const [vals, setVals] = useState<Record<L, string>>({ pl: e.edit.pl ?? "", en: e.edit.en ?? "", it: e.edit.it ?? "" });
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const edited = Object.values(e.edit).some(Boolean);
  const long = LANGS.some((l) => (e.base[l] ?? "").length > 90);
  const save = (v: Record<L, string>) =>
    start(async () => {
      const r = await saveMessage(e.key, v);
      setMsg(r.ok ? d.common.saved : d.common.error);
      if (r.ok) router.refresh();
    });
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[11px] text-black/45 dark:text-white/45">{e.key}</p>
          <p className="mt-0.5 line-clamp-2 text-sm">{e.edit[show] || e.base[show]}</p>
        </div>
        {edited && <span className="mt-1 shrink-0 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[10px] text-[#8A6A33] dark:text-[#C6A15B]">{t.edited}</span>}
        <Icon name="edit" className="mt-1 h-4 w-4 shrink-0 text-black/35 dark:text-white/35" />
      </button>
      {open && (
        <div className="space-y-4 border-t border-black/5 bg-black/[0.015] p-4 dark:border-white/10 dark:bg-white/[0.02]">
          {langs.map((l) => (
            <div key={l}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wider uppercase">{l} · {NAMES[l]}</span>
                {vals[l] && <button type="button" onClick={() => setVals({ ...vals, [l]: "" })} className="text-[11px] text-black/45 hover:text-black dark:text-white/45">{t.reset}</button>}
              </div>
              <textarea
                rows={long ? 4 : 2}
                value={vals[l]}
                placeholder={e.base[l]}
                onChange={(ev) => setVals({ ...vals, [l]: ev.target.value })}
                className={cn(textareaClass, vals[l] && "border-[#B08D57]/60")}
              />
              {vals[l] && <p className="mt-1 text-[11px] text-black/40 dark:text-white/40">{t.original}: {e.base[l]}</p>}
            </div>
          ))}
          <div className="flex items-center gap-3">
            <button type="button" disabled={pending} onClick={() => save(vals)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
            {edited && <button type="button" disabled={pending} onClick={() => { const z = { pl: "", en: "", it: "" }; setVals(z); save(z); }} className={btnGhost}>{t.reset}</button>}
            {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
          </div>
        </div>
      )}
    </li>
  );
}
