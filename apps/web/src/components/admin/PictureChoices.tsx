"use client";
/** N99: every picture a slot can show. The first one, the ready alternatives and whatever was there before: nothing is ever thrown away. */
import Image from "next/image";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { pickMedia } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { MEDIA_ALTS } from "@/lib/media-picks";
import { useToast } from "./Toaster";

const T = {
  pl: { open: "Zmień zdjęcie", title: "Wybierz zdjęcie", lead: "Dotknij zdjęcia, a od razu zobaczysz je na panelu. Żadne nie znika: do każdego możesz wrócić.", first: "Pierwsze", old: "Używane wcześniej", now: "Teraz", close: "Zamknij", saved: "Zdjęcie zmienione", err: "Nie udało się. Spróbuj jeszcze raz." },
  en: { open: "Change picture", title: "Choose the picture", lead: "Touch a picture and it is on the panel at once. None is ever deleted: you can always go back.", first: "The first one", old: "Used before", now: "Now", close: "Close", saved: "Picture changed", err: "It did not work. Try again." },
  it: { open: "Cambia foto", title: "Scegli la foto", lead: "Tocca una foto e la vedi subito sul pannello. Nessuna si cancella: puoi sempre tornare indietro.", first: "La prima", old: "Usata prima", now: "Adesso", close: "Chiudi", saved: "Foto cambiata", err: "Non ha funzionato. Riprova." },
};
const words = (l: string) => T[(l in T ? l : "en") as keyof typeof T];

export function PictureChoices({ slot, first, now, old = [], wide }: { slot: string; first: string; now: string; old?: string[]; wide?: boolean }) {
  const t = words(useLocale()), router = useRouter(), toast = useToast(), [busy, go] = useTransition(), [on, setOn] = useState(now);
  useEffect(() => setOn(now), [now]);
  const ready = MEDIA_ALTS[slot] ?? [], list = [...new Set([first, ...ready, now, ...old])];
  const same = (a: string, b: string) => a.split("/gen/").pop() === b.split("/gen/").pop();
  if (list.filter((u, i) => list.findIndex((x) => same(x, u)) === i).length < 2) return null;
  const pick = (u: string) => go(async () => { const was = on; setOn(u); const r = await pickMedia(slot, same(u, first) ? null : u); if (r.ok) toast(t.saved); else { setOn(was); toast(t.err, "error"); } router.refresh(); });
  return (
    <ul aria-busy={busy} className={cn("grid gap-3", wide ? "grid-cols-2" : "grid-cols-3 gap-1.5")}>
      {list.filter((u, i) => list.findIndex((x) => same(x, u)) === i).map((u) => {
        const sel = same(u, on), tag = sel ? t.now : same(u, first) ? t.first : ready.some((x) => same(x, u)) ? "" : t.old;
        return (
          <li key={u}><button type="button" disabled={busy} aria-pressed={sel} onClick={() => !sel && pick(u)} className={cn("group relative block aspect-[16/9] w-full overflow-hidden rounded-xl bg-black/10 ring-offset-2 ring-offset-[#FBF8F2] transition dark:ring-offset-[#17151A]", sel ? "ring-2 ring-[#B08D57]" : "hover:ring-1 hover:ring-[#B08D57]", busy && "opacity-60")}>
            <Image src={u} alt={tag || t.open} fill sizes={wide ? "240px" : "90px"} className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
            {tag && wide && <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[13px] leading-none text-white">{tag}</span>}
          </button></li>
        );
      })}
    </ul>
  );
}

/** The small button on a cover: the choices open on the right, the panel stays in sight. */
export function CoverPick({ slot, first, now, old, className }: { slot: string; first: string; now: string; old?: string[]; className?: string }) {
  const t = words(useLocale()), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; box.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-[14.5px] text-white transition-colors hover:bg-black/80", className)}><Icon name="camera" className="h-4 w-4 shrink-0" />{t.open}</button>
      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex justify-end bg-black/35" onClick={() => setOpen(false)}>
          <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.title} onClick={(e) => e.stopPropagation()} className="hov-rise h-dvh w-full max-w-[30rem] overflow-y-auto overscroll-contain bg-[#FBF8F2] px-6 pt-5 pb-10 text-[#17151A] outline-none dark:bg-[#17151A] dark:text-[#EDE8E0]">
            <div className="flex items-center justify-between gap-4"><h2 className="font-display text-3xl leading-tight">{t.title}</h2><button type="button" onClick={() => setOpen(false)} aria-label={t.close} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl hover:bg-black/5 dark:hover:bg-white/10">×</button></div>
            <p className="mt-2 mb-6 text-[16px] leading-relaxed opacity-75">{t.lead}</p>
            <PictureChoices wide slot={slot} first={first} now={now} old={old} />
          </div>
        </div>, document.body)}
    </>
  );
}
