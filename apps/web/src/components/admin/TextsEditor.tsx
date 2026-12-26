"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { saveMessage } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { overBy } from "@/lib/text-fit";
import { AI_IDEAS, KIND_NAME, kindOf, lostMarks, partLine, titleAbove, WHERE_UI, type NsWhere } from "@/lib/text-kind";
import type { AiFieldInfo } from "./AdminAiHelper";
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
export function TextsEditor({ entries, where = {}, d, lang, initialNs = "all", initialQ = "" }: { entries: TextEntry[]; where?: Record<string, NsWhere>; d: AdminDict; lang: string; initialNs?: string; initialQ?: string }) {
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
  const pref = (lang as L) in { pl: 1, en: 1, it: 1 } ? (lang as L) : "en";
  const show = langs.includes(pref) ? pref : langs[0]!;
  const [ai, setAi] = useState(false);
  useEffect(() => { const id = setTimeout(() => setAi(document.documentElement.dataset.aiHelper === "1"), 300); return () => clearTimeout(id); }, []);
  const byKey = useMemo(() => new Map(entries.map((e) => [e.key, e])), [entries]);
  const get = useCallback((k: string) => { const e = byKey.get(k); return e ? e.edit[pref] || e.base[pref] : undefined; }, [byKey, pref]);
  // The name of a group in the list on the side: its own title, for people.
  const nsName = (s: string) => get(`${s}.metaTitle`) || get(`${s}.title`) || where[s]?.pages[0]?.name || s;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase(), hit = finder(q);
    return entries.filter(
      (e) =>
        (ns === "all" || e.key.startsWith(`${ns}.`)) &&
        (!onlyEdited || Object.values(e.edit).some(Boolean)) &&
        (!onlyMissing || langs.some((l) => !e.edit[l])) &&
        (!s || !hit || e.key.toLowerCase().includes(s) || langs.some((l) => hit(e.edit[l] || e.base[l] || ""))),
    );
  }, [entries, q, ns, onlyEdited, onlyMissing, langs]);

  return (
    <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-[calc(var(--admin-top,0px)+1.5rem)] lg:self-start">
        <select value={ns} onChange={(e) => { setNs(e.target.value); setLimit(40); }} className={cn(inputClass, "lg:hidden")} aria-label={t.section}>
          <option value="all">{d.common.all} ({entries.length})</option>
          {spaces.map((s) => <option key={s} value={s}>{s}: {nsName(s).slice(0, 60)}</option>)}
        </select>
        <nav className="hidden max-h-[75vh] overflow-y-auto rounded-xl border border-black/[0.06] bg-white p-2 lg:block dark:border-white/10 dark:bg-white/[0.03]">
          {["all", ...spaces].map((s) => (
            <button key={s} type="button" onClick={() => { setNs(s); setLimit(40); }} className={cn("block w-full truncate rounded-md px-3 py-1.5 text-left text-sm", ns === s ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/65 hover:bg-black/5 dark:text-white/65")}>
              {s === "all" ? d.common.all : <><span className="block truncate">{nsName(s)}</span><span className="block truncate font-mono text-[10.5px] opacity-55">{s}</span></>}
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
            <p className="text-sm font-medium">{tl.label}</p>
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
            <Entry key={e.key} e={e} show={show} ui={pref} get={get} where={where[e.key.split(".")[0]!]} ai={ai} langs={langs} open={open === e.key} onToggle={() => setOpen(open === e.key ? null : e.key)} d={d} />
          ))}
        </ul>
        {list.length > limit && <button type="button" onClick={() => setLimit(limit + 60)} className={btnGhost}>{t.more}</button>}
      </div>
    </div>
  );
}

/** E28: the warning while writing, before the words come out of the button. */
const LONG: Record<L, string> = { pl: "Za długi o {n}%: może się nie zmieścić w przycisku lub etykiecie. Skróć go albo sprawdź na telefonie.", en: "Too long by {n}%: it may not fit its button or label. Shorten it or look at it on the phone.", it: "Troppo lungo del {n}%: può uscire dal pulsante o dall'etichetta. Accorcialo o guardalo sul telefono." };

/** The words of the editor added on 25/12/2026: the text itself in the field, where it belongs, ideas for that kind of writing. */
const ED: Record<L, { info: string; hide: string; key: string; title: string; where: string; kind: string; chars: string; ideas: string; back: string; original: string; lost: string; live: string; all: string; same: string }> = {
  pl: { info: "Gdzie to jest?", hide: "Zwiń", key: "Nazwa techniczna", title: "Część", where: "Gdzie widać", kind: "Rodzaj", chars: "Długość", ideas: "Pomysły AI", back: "Przywróć oryginał", original: "Oryginał", lost: "Brakuje: {m}. Bez tego tekst nie pokaże wszystkiego.", live: "Tekst jest już w polu: popraw go i zapisz. Puste pole wraca do oryginału.", all: "Przywróć wszystkie trzy", same: "bez zmian" },
  en: { info: "Where is it?", hide: "Close", key: "Technical name", title: "Part", where: "Where it shows", kind: "Kind", chars: "Length", ideas: "AI ideas", back: "Back to the original", original: "Original", lost: "Missing: {m}. Without it the text will not show everything.", live: "The text is already in the field: correct it and save. An empty field goes back to the original.", all: "All three back to the original", same: "unchanged" },
  it: { info: "Dov'è?", hide: "Chiudi", key: "Nome tecnico", title: "Parte", where: "Dove si vede", kind: "Tipo", chars: "Lunghezza", ideas: "Idee IA", back: "Torna all'originale", original: "Originale", lost: "Manca: {m}. Senza, il testo non mostrerà tutto.", live: "Il testo è già nel campo: correggilo e salva. Un campo vuoto torna all'originale.", all: "Tutte e tre all'originale", same: "non cambiato" },
};

function Entry({ e, show, ui, langs, open, onToggle, d, get, where, ai }: { e: TextEntry; show: L; ui: L; langs: L[]; open: boolean; onToggle: () => void; d: AdminDict; get: (k: string) => string | undefined; where?: NsWhere; ai: boolean }) {
  const t = d.content, x = ED[ui], w = WHERE_UI[ui];
  const router = useRouter();
  const now = (l: L) => e.edit[l] || e.base[l] || "";
  // The words of today are already in the field, ready to correct (owner's request, 25/12/2026).
  const [vals, setVals] = useState<Record<L, string>>({ pl: now("pl"), en: now("en"), it: now("it") });
  const [info, setInfo] = useState(false), [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const edited = Object.values(e.edit).some(Boolean), dirty = LANGS.some((l) => vals[l] !== now(l));
  const kind = kindOf(e.key, now(show)), title = titleAbove(e.key, get), part = partLine(e.key, now(show), ui, get, where);
  // Only what really differs from the original is kept as «edited».
  const save = (v: Record<L, string>) =>
    start(async () => {
      const own = Object.fromEntries(LANGS.map((l) => [l, v[l].trim() === e.base[l].trim() ? "" : v[l]])) as Record<L, string>;
      const r = await saveMessage(e.key, own);
      setMsg(r.ok ? d.common.saved : d.common.error);
      if (r.ok) { setVals(Object.fromEntries(LANGS.map((l) => [l, own[l].trim() ? own[l] : e.base[l]])) as Record<L, string>); router.refresh(); }
    });
  return (
    <li>
      <div className="flex w-full items-start gap-2 px-4 py-3">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-start gap-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 block text-[15px] leading-snug">{now(show)}</span>
            <span className="mt-1 block text-[13px] leading-snug text-black/65 [overflow-wrap:anywhere] dark:text-white/65">({w.part} {part})</span>
            <span className="mt-0.5 block truncate font-mono text-[11px] text-black/40 dark:text-white/40">{e.key}</span>
          </span>
          {edited && <span className="mt-0.5 shrink-0 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[11px] text-[#8A6A33] dark:text-[#C6A15B]">{t.edited}</span>}
          <Icon name="edit" className="mt-1 h-4 w-4 shrink-0 text-black/35 dark:text-white/35" />
        </button>
        <button type="button" onClick={() => setInfo((o) => !o)} aria-expanded={info} aria-label={`${x.info} ${now(show).slice(0, 60)}`} title={x.info} className={cn("-my-1 grid h-10 w-10 shrink-0 place-items-center rounded-full border font-serif text-[17px] italic transition", info ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 text-black/55 dark:border-white/15 dark:text-white/60")}>i</button>
      </div>
      {info && (
        <dl className="mx-4 mb-3 grid gap-x-5 gap-y-2 rounded-xl bg-[#B08D57]/[0.08] p-4 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          {title && <><dt className="text-black/55 dark:text-white/55">{x.title}</dt><dd className="[overflow-wrap:anywhere]">«{title}»</dd></>}
          <dt className="text-black/55 dark:text-white/55">{x.where}</dt>
          <dd className="flex min-w-0 flex-wrap gap-1.5">
            {where?.all ? w.all : where?.pages.length ? where.pages.map((p) => p.link ? <a key={p.route} href={`/${ui}${p.link === "/" ? "" : p.link}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-black/10 bg-white px-2.5 hover:border-[#B08D57] dark:border-white/15 dark:bg-white/5"><Icon name="external" className="h-3.5 w-3.5 shrink-0 text-[#B08D57]" /> <span className="truncate">{p.name}</span></a> : <span key={p.route} className="inline-flex min-h-9 items-center rounded-lg border border-black/10 px-2.5 dark:border-white/15">{p.name}</span>) : w.inner}
            {!!where?.more && <span className="self-center text-black/55 dark:text-white/55">{w.more.replace("{n}", String(where.more))}</span>}
          </dd>
          <dt className="text-black/55 dark:text-white/55">{x.kind}</dt><dd>{KIND_NAME[kind][ui]}</dd>
          <dt className="text-black/55 dark:text-white/55">{x.key}</dt><dd className="font-mono text-xs leading-5 [overflow-wrap:anywhere]">{e.key}</dd>
        </dl>
      )}
      {open && (
        <div ref={box} className="space-y-5 border-t border-black/5 bg-black/[0.015] p-4 dark:border-white/10 dark:bg-white/[0.02]">
          <p className="text-[13px] leading-snug text-black/55 dark:text-white/55">{x.live}</p>
          {langs.map((l) => {
            const k = kindOf(e.key, e.base[l]), own = vals[l].trim() !== e.base[l].trim(), lost = lostMarks(e.base[l], vals[l]), id = `txt-${e.key}-${l}`;
            const say: AiFieldInfo = {
              about: `Kind of text: ${KIND_NAME[k].en}. ${title ? `It belongs to the part titled «${title}». ` : ""}${where?.all ? "It shows on every page." : where?.pages.length ? `Pages: ${where.pages.slice(0, 3).map((p) => p.route).join(", ")}.` : ""} Original: """${e.base[l].slice(0, 400)}"""`,
              lang: l, ideas: AI_IDEAS[k].map((i) => ({ name: i.name[ui], ask: i.ask })), from: Object.fromEntries(LANGS.filter((o) => o !== l).map((o) => [o, vals[o]])),
            };
            return (
              <div key={l}>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <label htmlFor={id} className="text-sm font-medium"><span className="mr-1.5 rounded bg-[#B08D57]/20 px-1.5 py-0.5 font-mono text-[11px] uppercase">{l}</span>{NAMES[l]}</label>
                  <span className="flex flex-wrap items-center gap-x-3">
                    {ai && AI_IDEAS[k].length > 0 && <button type="button" onClick={() => { const f = box.current?.querySelector<HTMLTextAreaElement>(`[data-lang="${l}"]`); if (f) dispatchEvent(new CustomEvent("hov-ai-field", { detail: f })); }} className="inline-flex min-h-9 items-center gap-1.5 text-[13px] text-[#8A6A33] underline underline-offset-4 dark:text-[#C6A15B]"><Icon name="star" className="h-3.5 w-3.5" /> {x.ideas}</button>}
                    {own && <button type="button" onClick={() => setVals({ ...vals, [l]: e.base[l] })} className="min-h-9 text-[13px] text-black/60 underline underline-offset-4 dark:text-white/60">{x.back}</button>}
                  </span>
                </div>
                <textarea
                  id={id} data-lang={l} data-ai={JSON.stringify(say)}
                  rows={Math.min(12, Math.max(2, Math.ceil(Math.max(vals[l].length, e.base[l].length) / 62) + (vals[l].match(/\n/g)?.length ?? 0)))}
                  value={vals[l]}
                  onChange={(ev) => { setVals({ ...vals, [l]: ev.target.value }); setMsg(""); }}
                  className={cn(textareaClass, "text-[16px] leading-relaxed [field-sizing:content]", own && "border-[#B08D57]/60")}
                />
                {lost.length > 0 && vals[l].trim() && <p role="alert" className="mt-1.5 text-[13px] text-red-700 dark:text-red-300">{x.lost.replace("{m}", lost.join(", "))}</p>}
                {own && overBy(LANGS.map((o) => e.base[o]), vals[l]) > 0 && <p role="status" className="mt-1.5 text-[15px] text-[#8A5A1E] dark:text-[#E3B975]">{LONG[ui].replace("{n}", String(overBy(LANGS.map((o) => e.base[o]), vals[l])))}</p>}
                {own && <p className="mt-1.5 text-[13px] leading-snug text-black/50 [overflow-wrap:anywhere] dark:text-white/50">{x.original}: {e.base[l]}</p>}
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={pending || !dirty} onClick={() => save(vals)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
            {edited && <button type="button" disabled={pending} onClick={() => save({ ...e.base })} className={btnGhost}>{x.all}</button>}
            {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
          </div>
        </div>
      )}
    </li>
  );
}
