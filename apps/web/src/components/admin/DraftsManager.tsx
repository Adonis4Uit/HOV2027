"use client";
/** E23 «Draft and publish»: open the draft, what is inside (before and after), look at the site with it, publish everything together. */
import { useFormatter, useLocale } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { draftOp } from "@/lib/draft-client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "./ui";

export type DraftItem = { what: "text" | "setting" | "media"; key: string; lang: string; at: string; name: string; href: string; before: string; after: string; /** The published one was changed after the draft. */ newer: boolean };
const T = {
  pl: { open: "Otwórz szkic", close: "Zamknij szkic", closeH: "Szkic zostaje zapisany. Ty znów widzisz stronę tak jak wszyscy i zmieniasz ją od razu.", offT: "Szkic jest zamknięty", offH: "Teraz każda zmiana trafia od razu na stronę. Kiedy otworzysz szkic, teksty, obrazy, kolory, menu i układ strony głównej zapiszą się na boku: obejrzysz je na prawdziwej stronie tylko Ty, a potem opublikujesz wszystkie naraz.", onT: "Szkic jest otwarty", onH: "Zmieniaj teksty, obrazy i wygląd tak jak zwykle: zapisują się tutaj. Ceny, przełączniki, płatności i rzeczy w sklepie zapisują się nadal od razu na stronie.", look: "Obejrzyj stronę", edit: "Zmień", texts: "Teksty", pics: "Obrazy", theme: "Kolory", menus: "Menu", pub: "Opublikuj wszystko", pubbing: "Publikuję…", sure: (n: number) => `Opublikować zmiany ze szkicu: ${n}? Od razu zobaczą je wszyscy.`, done: (n: number) => `Opublikowane zmiany: ${n}`, drop: "Odrzuć", dropAll: "Odrzuć cały szkic", sureOne: "Odrzucić tę zmianę?", sureAll: "Odrzucić wszystkie zmiany ze szkicu? Tego nie można cofnąć.", none: "Szkic jest pusty.", list: "W szkicu", before: "Teraz na stronie", after: "W szkicu", orig: "Oryginał", newer: "Na stronie zmieniono to później niż w szkicu: publikacja zastąpi tę nowszą zmianę.", noDb: "Szkic zacznie działać po aktualizacji bazy danych.", bad: "Nie udało się. Spróbuj jeszcze raz.", whole: "Całe ustawienie" },
  en: { open: "Open the draft", close: "Close the draft", closeH: "The draft stays saved. You see the site like everybody else again and change it directly.", offT: "The draft is closed", offH: "Now every change goes straight to the site. When you open the draft, texts, pictures, colours, menus and the layout of the home page are saved apart: only you see them on the real site, then you publish them all together.", onT: "The draft is open", onH: "Change texts, pictures and look as usual: they are saved here. Prices, switches, payments and the pieces of the shop still go straight to the site.", look: "Look at the site", edit: "Change", texts: "Texts", pics: "Pictures", theme: "Colours", menus: "Menus", pub: "Publish everything", pubbing: "Publishing…", sure: (n: number) => `Publish the changes of the draft: ${n}? Everybody will see them at once.`, done: (n: number) => `Changes published: ${n}`, drop: "Discard", dropAll: "Discard the whole draft", sureOne: "Discard this change?", sureAll: "Discard all the changes of the draft? It can't be undone.", none: "The draft is empty.", list: "In the draft", before: "On the site now", after: "In the draft", orig: "Original", newer: "On the site this was changed after the draft: publishing replaces that newer change.", noDb: "The draft will work after the update of the database.", bad: "It didn't work. Try again.", whole: "The whole setting" },
  it: { open: "Apri la bozza", close: "Chiudi la bozza", closeH: "La bozza resta salvata. Rivedi il sito come tutti gli altri e lo modifichi direttamente.", offT: "La bozza è chiusa", offH: "Adesso ogni modifica va subito sul sito. Quando apri la bozza, testi, immagini, colori, menu e composizione della home si salvano a parte: li vedi solo tu sul sito vero, poi li pubblichi tutti insieme.", onT: "La bozza è aperta", onH: "Cambia testi, immagini e aspetto come sempre: si salvano qui. Prezzi, interruttori, pagamenti e capi del negozio vanno ancora subito sul sito.", look: "Guarda il sito", edit: "Modifica", texts: "Testi", pics: "Immagini", theme: "Colori", menus: "Menu", pub: "Pubblica tutto", pubbing: "Pubblico…", sure: (n: number) => `Pubblicare le modifiche della bozza: ${n}? Le vedranno subito tutti.`, done: (n: number) => `Modifiche pubblicate: ${n}`, drop: "Scarta", dropAll: "Scarta tutta la bozza", sureOne: "Scartare questa modifica?", sureAll: "Scartare tutte le modifiche della bozza? Non si può annullare.", none: "La bozza è vuota.", list: "Nella bozza", before: "Adesso sul sito", after: "Nella bozza", orig: "Originale", newer: "Sul sito questa voce è stata cambiata dopo la bozza: pubblicando, sostituisci quella modifica più recente.", noDb: "La bozza funzionerà dopo l'aggiornamento del database.", bad: "Non ha funzionato. Riprova.", whole: "Tutta l'impostazione" },
};

export function DraftsManager({ on, items }: { on: boolean; items: DraftItem[] }) {
  const t = T[adminLang(useLocale())], fmt = useFormatter(), toast = useToast(), router = useRouter(), [busy, setBusy] = useState("");
  const run = async (op: "on" | "off" | "publish" | "drop", row?: DraftItem) => {
    if (op === "publish" && !confirm(t.sure(items.length))) return;
    if (op === "drop" && !confirm(row ? t.sureOne : t.sureAll)) return;
    setBusy(op); const r = await draftOp(op, row && { what: row.what, key: row.key, lang: row.lang });
    if (!r.ok) { setBusy(""); toast(r.error === "no_db" ? t.noDb : t.bad, "error"); return; }
    if (op === "drop") { setBusy(""); router.refresh(); return; }
    if (op === "publish") toast(t.done(r.n ?? items.length), "ok");
    window.setTimeout(() => location.reload(), op === "publish" ? 1200 : 0);
  };
  const soft = "text-[15px] leading-relaxed text-black/65 dark:text-white/65", box = "min-w-0 rounded-xl border border-black/8 p-4 text-[15px] leading-relaxed break-words whitespace-pre-line dark:border-white/12";
  const side = (x: DraftItem, v: string) => x.what === "media" ? (v ? <img src={v} alt="" loading="lazy" className="max-h-48 w-auto max-w-full rounded-lg" /> : <span className={soft}>{t.orig}</span>) : v.length > 600 ? `${v.slice(0, 600)}…` : v || <span className={soft}>{t.orig}</span>;
  return (
    <div className="space-y-6">
      <Card title={on ? t.onT : t.offT}>
        <p className={cn(soft, "max-w-3xl")}>{on ? t.onH : t.offH}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {on ? (<>
            <a href="/" target="_blank" rel="noreferrer" className={cn(btnPrimary, "inline-flex min-h-11 items-center gap-2")}><Icon name="eye" className="h-4 w-4" />{t.look}</a>
            {([["/admin/content", t.texts], ["/admin/media?v=img", t.pics], ["/admin/theme", t.theme], ["/admin/menus", t.menus]] as const).map(([h, n]) => <Link key={h} href={h} className={cn(btnGhost, "inline-flex min-h-11 items-center")}>{n}</Link>)}
          </>) : <button type="button" disabled={!!busy} onClick={() => void run("on")} className={cn(btnPrimary, "min-h-11")}>{t.open}</button>}
        </div>
        {on && <div className="mt-6 border-t border-black/8 pt-5 dark:border-white/10"><button type="button" disabled={!!busy} onClick={() => void run("off")} className={cn(btnGhost, "min-h-11")}>{t.close}</button><p className={cn(soft, "mt-2 max-w-3xl")}>{t.closeH}</p></div>}
      </Card>
      <Card title={`${t.list} · ${items.length}`}>
        {!items.length ? <p className={soft}>{t.none}</p> : (<>
          <div className="mb-6 flex flex-wrap gap-3"><button type="button" disabled={!!busy} onClick={() => void run("publish")} className={cn(btnPrimary, "min-h-11")}>{busy === "publish" ? t.pubbing : t.pub}</button><button type="button" disabled={!!busy} onClick={() => void run("drop")} className={btnDanger}>{t.dropAll}</button></div>
          <ul className="divide-y divide-black/8 dark:divide-white/10">{items.map((x) => (
            <li key={`${x.what}|${x.key}|${x.lang}`} className="py-5 first:pt-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><div className="min-w-0 flex-1 basis-60"><h3 className="text-[17px] font-medium break-words">{x.name}{x.lang && ` · ${x.lang.toUpperCase()}`}</h3><p className={cn(soft, "text-[14px]")}>{fmt.dateTime(new Date(x.at), { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" })}</p></div><Link href={x.href} className={cn(btnGhost, "inline-flex min-h-11 items-center")}>{t.edit}</Link><button type="button" disabled={!!busy} onClick={() => void run("drop", x)} className={cn(btnGhost, "min-h-11")}>{t.drop}</button></div>
              {x.newer && <p className="mt-2 text-[15px] text-amber-800 dark:text-amber-300">{t.newer}</p>}
              {x.what === "setting" ? <p className={cn(soft, "mt-2")}>{t.whole}</p> : <div className="mt-3 grid gap-3 md:grid-cols-2"><div className={box}><p className={cn(soft, "mb-1 text-[14px]")}>{t.before}</p>{side(x, x.before)}</div><div className={cn(box, "border-[#B08D57]/60")}><p className={cn(soft, "mb-1 text-[14px]")}>{t.after}</p>{side(x, x.after)}</div></div>}
            </li>
          ))}</ul></>)}
      </Card>
    </div>
  );
}
