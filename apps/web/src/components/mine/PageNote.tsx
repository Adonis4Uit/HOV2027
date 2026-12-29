"use client";
// D43: «a note for you» at the end of every page worth coming back to, in the site and in the HOV APP. Seen only by who wrote it.
import { Speak } from "@/components/ui/Speak";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { NOTE_MAX, noteRef, useNotes } from "@/lib/my-notes";
import { track } from "@/lib/track";

/** The field: used here and in the menu of the long press. */
export function NoteForm({ at, title, start = "", onDone, dark }: { at: string; title?: string; start?: string; onDone: (kept: boolean) => void; dark?: boolean }) {
  const t = useTranslations("PageNote"), id = useId(), { write } = useNotes(), [v, setV] = useState(start), [bad, setBad] = useState(false), box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const b = box.current; if (b) { b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length); } }, []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); void write(at, v, title).then((ok) => { if (ok && v.trim() && !start) track("note.write"); setBad(!ok); if (ok) onDone(!!v.trim()); }); }}>
      <label htmlFor={id} className="sr-only">{t("label")}</label>
      <textarea ref={box} id={id} rows={4} maxLength={NOTE_MAX} value={v} onChange={(e) => setV(e.target.value)} placeholder={t("ph")} className={cn("w-full rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-[#C9A46A]", dark ? "border-white/25" : "border-current/25")} /><Speak value={v} max={NOTE_MAX} onText={setV} />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2"><button type="submit" className="min-h-12 rounded-full bg-[#C9A46A] px-7 text-[16.5px] text-[#1A0A14]">{t("save")}</button><button type="button" onClick={() => onDone(!!start)} className="min-h-12 text-[16.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("cancel")}</button></div>
      {bad && <p role="alert" className="mt-3 text-[16px]">{t("bad")}</p>}
    </form>
  );
}

export function PageNote({ app }: { app?: boolean }) {
  const t = useTranslations("PageNote"), on = useFeature("privateNotes"), path = usePathname(), ref = noteRef(path), { items, of, drop } = useNotes(), fmt = useFormatter(), [edit, setEdit] = useState(false), n = of(ref);
  useEffect(() => setEdit(false), [path]);
  if (!on || !ref || !items) return null;
  return (
    <aside data-noprint aria-label={t("title")} className={cn("[body:has([data-lost])_&]:hidden", app ? "px-5 pt-14 pb-2" : "mx-auto max-w-[1440px] hov-x pt-16")}>
      <div className={cn("border-t pt-7", app ? "border-white/15" : "border-hairline")}>
        {edit ? <div className="max-w-xl"><p className="mb-4 font-display text-2xl leading-tight">{t("title")}</p><NoteForm at={ref} title={document.querySelector("h1")?.textContent ?? undefined} start={n?.data.x} onDone={() => setEdit(false)} /></div>
        : n ? (
          <div className="max-w-xl">
            <p className="font-display text-2xl leading-tight">{t("title")}</p>
            <p className="mt-4 border-l-2 border-gold pl-5 text-[17.5px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{n.data.x}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-6 text-[15.5px]"><span className="opacity-65">{fmt.dateTime(new Date(n.at), { day: "numeric", month: "long", year: "numeric" })}</span><button type="button" onClick={() => setEdit(true)} className="min-h-11 underline decoration-[#C9A46A] underline-offset-[6px]">{t("edit")}</button><button type="button" onClick={() => void drop(ref)} className="min-h-11 underline decoration-[#C9A46A] underline-offset-[6px]">{t("remove")}</button><Link href={app ? "/hovapp/saved" : "/account/saved"} className="inline-flex min-h-11 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t("all")}</Link></p>
          </div>
        ) : <button type="button" onClick={() => setEdit(true)} className="group inline-flex min-h-12 items-center gap-3.5 text-left"><Icon name="edit" className="h-5 w-5 shrink-0 text-gold" /><span><span className="block font-display text-2xl leading-tight group-hover:text-gold">{t("write")}</span><span className="mt-1 block text-[15.5px] opacity-70">{t("only")}</span></span></button>}
      </div>
    </aside>
  );
}
