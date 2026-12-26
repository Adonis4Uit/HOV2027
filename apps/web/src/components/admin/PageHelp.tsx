"use client";
// The «?» of every page of the dashboard (F11): what the page is for, how it is used, what to mind, one example to try, the inner pages, and a note of the house for whoever works here.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { ADMIN_TOOLS } from "@/lib/admin-index";
import type { PageHelp as Help } from "@/lib/admin-page-help";
import { cn } from "@/lib/cn";
import type { L3p } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { L3Field } from "./L3Field";
import { l, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnPrimary } from "./ui";

const T = {
  q: l("Wyjaśnij tę stronę", "Explain this page", "Spiegami questa pagina"), h: [l("Do czego służy", "What it is for", "A che cosa serve"), l("Jak się jej używa", "How it is used", "Come si usa"), l("Na co uważać", "What to mind", "A che cosa fare attenzione")], ex: l("Spróbuj teraz", "Try it now", "Provaci adesso"), inside: l("W tym dziale", "In this section", "In questa sezione"), guide: l("Dłuższa instrukcja", "The longer guide", "La guida più lunga"), close: l("Zamknij", "Close", "Chiudi"), none: l("Ta strona nie ma jeszcze wyjaśnienia. Możesz je dopisać poniżej.", "This page has no explanation yet. You can write one below.", "Questa pagina non ha ancora una spiegazione. Puoi scriverla qui sotto."), wait: l("Otwieram…", "Opening…", "Apro…"),
  note: l("Nasza notatka", "Our note", "La nostra nota"), write: l("Dodaj notatkę dla tych, którzy tu pracują", "Add a note for whoever works here", "Aggiungi una nota per chi lavora qui"), change: l("Zmień notatkę", "Change the note", "Cambia la nota"), save: l("Zapisz", "Save", "Salva"), saved: l("Notatka zapisana", "Note saved", "Nota salvata"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"), more: l("Pokaż wszystkie ({n})", "Show all ({n})", "Mostra tutte ({n})"),
};
/** Sections with a longer guide in Admin, Guides. */
const LONG = new Set(["overview", "control", "products", "orders", "discounts", "sections", "site", "oracle", "journal", "users", "emails", "drafts", "readings", "ai"]);
export function PageHelp({ sec, name }: { sec: string; name: string }) {
  const L = useL(), toast = useToast(), [open, setOpen] = useState(false), [all, setAll] = useState<Record<string, Help> | null>(null), [notes, setNotes] = useState<Record<string, L3p>>({}), [edit, setEdit] = useState<L3p | null>(null), [full, setFull] = useState(false), [busy, setBusy] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { setOpen(false); setEdit(null); setFull(false); }, [sec]);
  useEffect(() => {
    if (!open) return;
    if (!all) void import("@/lib/admin-page-help").then((m) => setAll(m.PAGE_HELP), () => setAll({}));
    void supabaseBrowser().from("site_settings").select("value").eq("key", "page_help").maybeSingle().then(({ data }) => { if (data?.value && typeof data.value === "object") setNotes(data.value as Record<string, L3p>); });
    const was = document.activeElement as HTMLElement | null, k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    box.current?.focus(); addEventListener("keydown", k); return () => { removeEventListener("keydown", k); was?.focus?.(); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const x = all?.[sec], own = notes[sec], words = own?.[L]?.trim() || own?.pl?.trim() || own?.it?.trim() || own?.en?.trim(), tools = ADMIN_TOOLS.filter((t) => t.sec === sec && t.href !== `/admin/${sec}`), show = full ? tools : tools.slice(0, 6);
  const save = async () => {
    setBusy(true);
    const { data } = await supabaseBrowser().from("site_settings").select("value").eq("key", "page_help").maybeSingle(), next = { ...((data?.value ?? {}) as Record<string, L3p>) };
    if (edit && Object.values(edit).some((v) => v?.trim())) next[sec] = edit; else delete next[sec];
    const r = await setSetting("page_help", next); setBusy(false); toast(r.ok ? T.saved[L] : T.bad[L], r.ok ? "ok" : "error"); if (r.ok) { setNotes(next); setEdit(null); }
  };
  return (
    <>
      <button type="button" aria-label={`${T.q[L]}: ${name}`} title={T.q[L]} onClick={() => setOpen(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-black/10 font-display text-lg leading-none text-black/65 transition hover:border-[#C6A15B] hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:text-white">?</button>
      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex justify-end bg-black/45" onClick={() => setOpen(false)}>
          <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${T.q[L]}: ${name}`} onClick={(e) => e.stopPropagation()} className="hov-rise h-dvh w-full max-w-[30rem] overflow-y-auto overscroll-contain bg-[#FBF8F2] px-6 pt-5 pb-10 text-[#17151A] shadow-2xl outline-none sm:px-8 dark:bg-[#18161B] dark:text-[#EDE8E0]">
            <div className="flex items-center justify-between gap-4"><h2 className="font-display text-3xl leading-tight">{name}</h2><button type="button" onClick={() => setOpen(false)} aria-label={T.close[L]} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button></div>
            {!all ? <p className="mt-6 text-[16px] opacity-60">{T.wait[L]}</p> : !x ? <p className="mt-6 text-[16px] leading-relaxed">{T.none[L]}</p> : <>
              <dl className="mt-6 space-y-5">{x.lines[L].map((s, i) => <div key={i}><dt className="text-[15px] text-[#8A6A33] dark:text-[#D9BC8A]">{T.h[i]![L]}</dt><dd className="mt-0.5 text-[17px] leading-relaxed">{s}</dd></div>)}</dl>
              <div className="mt-6 rounded-2xl border border-[#C6A15B]/50 bg-[#C6A15B]/10 p-5"><p className="font-display text-xl">{T.ex[L]}</p><p className="mt-1 text-[16px] leading-relaxed">{x.ex[L]}</p></div></>}
            {words && !edit && <div className="mt-6"><p className="text-[15px] text-[#8A6A33] dark:text-[#D9BC8A]">{T.note[L]}</p><p className="mt-0.5 text-[17px] leading-relaxed whitespace-pre-line">{words}</p></div>}
            {show.length > 0 && <div className="mt-7"><p className="mb-1 text-[15px] text-[#8A6A33] dark:text-[#D9BC8A]">{T.inside[L]}</p><ul className="divide-y divide-black/[0.07] dark:divide-white/10">{show.map((t) => <li key={t.id}><Link href={t.href} onClick={() => setOpen(false)} className="block py-3 hover:text-[#8A6A33] dark:hover:text-[#D9BC8A]"><span className="block text-[16px] leading-snug">{t.title[L]}</span><span className="mt-0.5 block text-[14px] leading-snug text-black/55 dark:text-white/55">{t.info[L]}</span></Link></li>)}</ul>{!full && tools.length > 6 && <button type="button" onClick={() => setFull(true)} className="min-h-11 text-[15px] underline underline-offset-4">{T.more[L].replace("{n}", String(tools.length))}</button>}</div>}
            {LONG.has(sec) && <Link href="/admin/guides" onClick={() => setOpen(false)} className="mt-5 inline-flex min-h-11 items-center gap-2 text-[16px] underline underline-offset-4"><Icon name="journal" className="h-4 w-4" />{T.guide[L]}</Link>}
            <div className="mt-6 border-t border-black/[0.08] pt-5 dark:border-white/10">{edit ? <div className="space-y-3"><L3Field label={T.note[L]} value={edit} onChange={setEdit} about={`a note for the people who work on the dashboard page «${name}»`} rows={4} max={800} /><button type="button" disabled={busy} onClick={save} className={cn(btnPrimary, "!h-12")}>{T.save[L]}</button></div> : <button type="button" onClick={() => setEdit(own ?? {})} className="min-h-11 text-left text-[15px] underline underline-offset-4 opacity-75">{words ? T.change[L] : T.write[L]}</button>}</div>
          </div>
        </div>, document.body)}
    </>
  );
}
