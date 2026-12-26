"use client";
// Admin › Today › The look (idea E24): what the weekly look at the site with a real browser found. Made by .github/workflows/look.yml.
import { useFormatter } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { LOOK_RAW, LOOK_RUN, type LookPage, type LookReport } from "@/lib/look-guard";
import { l, pill, soft, useL } from "./studio/kit";
import { btnGhost, Card } from "./ui";

const T = {
  none: l("Strażnik jeszcze nie patrzył na stronę. Pierwszy raz w poniedziałek rano albo teraz, przyciskiem poniżej.", "The guardian has not looked at the site yet. The first time is on Monday morning, or now with the button below.", "Il guardiano non ha ancora guardato il sito. La prima volta è lunedì mattina, oppure adesso con il pulsante qui sotto."),
  good: l("Wszystko wygląda tak, jak powinno", "Everything looks as it should", "Tutto si vede come deve"), bad: l("Miejsca do obejrzenia: {n}", "Places to look at: {n}", "Punti da guardare: {n}"),
  last: l("Ostatnie spojrzenie: {d}. Obejrzane widoki: {n}, na telefonie i na komputerze.", "Last look: {d}. Views opened: {n}, on a phone and on a computer.", "Ultimo sguardo: {d}. Viste aperte: {n}, su telefono e su computer."),
  off: l("Strażnik jest wyłączony w Opcjach.", "The guardian is switched off in Options.", "Il guardiano è spento in Opzioni."),
  how: l("Co poniedziałek prawdziwa przeglądarka otwiera strony, szuka tego, co się rozjechało, i porównuje zdjęcia z poprzednim tygodniem.", "Every Monday a real browser opens the pages, looks for what is out of place and compares the pictures with the week before.", "Ogni lunedì un browser vero apre le pagine, cerca quello che è fuori posto e confronta le foto con la settimana prima."),
  run: l("Spójrz teraz (GitHub: «Run workflow»)", "Look now (GitHub: «Run workflow»)", "Guarda adesso (GitHub: «Run workflow»)"),
  problems: l("Do obejrzenia", "To look at", "Da guardare"), changed: l("Wygląda inaczej niż tydzień temu", "Looks different from last week", "Diverso dalla settimana scorsa"), all: l("Wszystkie strony", "All the pages", "Tutte le pagine"),
  phone: l("telefon", "phone", "telefono"), pc: l("komputer", "computer", "computer"), open: l("Otwórz stronę", "Open the page", "Apri la pagina"), pic: l("Zdjęcia", "Pictures", "Foto"), was: l("Tydzień temu", "A week ago", "Una settimana fa"), is: l("Teraz", "Now", "Adesso"), diff: l("{n}% zdjęcia jest inne", "{n}% of the picture is different", "{n}% della foto è diverso"),
  zero: l("Nic do pokazania w tej grupie.", "Nothing to show in this group.", "Niente da mostrare in questo gruppo."),
  k: { wide: l("Strona jest szersza niż ekran", "The page is wider than the screen", "La pagina è più larga dello schermo"), cut: l("Tekst nie mieści się w swoim polu", "The text does not fit in its place", "Il testo non sta nel suo spazio"), thin: l("Tekst ściśnięty w wąskiej kolumnie", "Text squeezed into a narrow column", "Testo schiacciato in una colonna stretta"), picture: l("Zdjęcie się nie wczytuje", "A picture does not load", "Una foto non si carica"), key: l("Brakuje tłumaczenia", "A translation is missing", "Manca una traduzione"), status: l("Strona się nie otwiera", "The page does not open", "La pagina non si apre"), error: l("Błąd w stronie", "An error in the page", "Un errore nella pagina") } as Record<string, Record<"pl" | "en" | "it", string>>,
};
export function LookGuard({ report, on }: { report: LookReport | null; on: boolean }) {
  const L = useL(), f = useFormatter(), pages = report?.pages ?? [], bad = pages.filter((x) => x.problems.length), diff = pages.filter((x) => (x.change ?? 0) >= 15), [g, setG] = useState<"bad" | "diff" | "all">(bad.length || !diff.length ? "bad" : "diff"), [see, setSee] = useState("");
  const list = g === "bad" ? bad : g === "diff" ? [...diff].sort((a, b) => (b.change ?? 0) - (a.change ?? 0)) : pages, say = (s: string, n: number | string, d = "") => s.replace("{n}", String(n)).replace("{d}", d);
  const shot = (x: LookPage, src: string, name: string) => <figure key={src} className={cn("min-w-0", x.w < 700 ? "w-40 sm:w-56" : "w-full lg:flex-1")}><figcaption className="mb-1 text-[14px]">{name}</figcaption>{/* eslint-disable-next-line @next/next/no-img-element */}<a href={LOOK_RAW + src} target="_blank" rel="noreferrer" className="block max-h-[70vh] overflow-hidden rounded-lg border border-black/10 dark:border-white/15"><img src={`${LOOK_RAW}${src}?t=${report?.at ?? ""}`} alt="" loading="lazy" className="w-full" /></a></figure>;
  return (
    <div className="space-y-6">
      <Card>
        <p className="font-display text-[1.7rem] leading-tight">{!report ? T.none[L] : bad.length ? say(T.bad[L], bad.reduce((s, x) => s + x.problems.length, 0)) : T.good[L]}</p>
        {report && <p className={cn("mt-2", soft)}>{say(T.last[L], pages.length, f.dateTime(new Date(report.at), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}</p>}
        <p className={cn("mt-2 max-w-3xl", soft)}>{on ? T.how[L] : T.off[L]}</p>
        <a href={LOOK_RUN} target="_blank" rel="noreferrer" className={cn(btnGhost, "mt-4 h-auto min-h-11 py-2")}>{T.run[L]}</a>
      </Card>
      {report && <Card>
        <div className="flex flex-wrap gap-2">{([["bad", T.problems[L], bad.length], ["diff", T.changed[L], diff.length], ["all", T.all[L], pages.length]] as const).map(([k, n, c]) => <button key={k} type="button" aria-pressed={g === k} onClick={() => setG(k)} className={pill(g === k)}>{n} ({c})</button>)}</div>
        {!list.length ? <p className={cn("mt-5", soft)}>{T.zero[L]}</p> : <ul className="mt-4 divide-y divide-black/[0.07] dark:divide-white/10">{list.map((x) => { const id = `${x.p}@${x.w}`, o = see === id; return (
          <li key={id} className="py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><p className="min-w-0 flex-1 basis-56 text-[16px] font-medium break-words">{x.p} <span className="font-normal opacity-65">{T[x.w < 700 ? "phone" : "pc"][L]}</span></p><a href={x.p} target="_blank" rel="noreferrer" className={btnGhost}>{T.open[L]}</a>{x.img && <button type="button" aria-expanded={o} onClick={() => setSee(o ? "" : id)} className={btnGhost}>{T.pic[L]}</button>}</div>
            {x.problems.length > 0 && <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed">{x.problems.map((p, i) => <li key={i} className="break-words"><b className="font-medium">{T.k[p.k]?.[L] ?? p.k}</b>{p.t && <>: <span className="opacity-75">{p.t}</span></>}</li>)}</ul>}
            {(x.change ?? 0) >= 15 && <p className={cn("mt-2", soft)}>{say(T.diff[L], x.change ?? 0)}</p>}
            {o && x.img && <div className="mt-4 flex flex-wrap gap-4">{x.old && shot(x, x.old, T.was[L])}{shot(x, x.img, T.is[L])}</div>}
          </li>); })}</ul>}
      </Card>}
    </div>
  );
}
