"use client";
// Dashboard › Social › the entrance page for Instagram (C44, 25/12): buttons, order, texts in three languages.
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { sayL3 } from "@/lib/l3";
import { LINK_ICONS, LINKS_DEFAULT, normalizeLinks, type LinkItem, type LinksPage } from "@/lib/links-page";
import { setSetting } from "@/lib/save-setting";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  pl: { title: "Strona wejściowa z Instagrama", lead: "Wpisz w profilu na Instagramie adres houseofvenus.pl/ig: prowadzi do strony z linkami na teraz. Kolejność jest taka jak tutaj; nowe rzeczy i ostatni artykuł wybierają się same.", copy: "Kopiuj adres", copied: "Adres skopiowany", see: "Zobacz stronę", head: "Tytuł", note: "Zdanie pod tytułem", up: "Wyżej", down: "Niżej", edit: "Zmień", close: "Zamknij", add: "Dodaj link", del: "Usuń", label: "Napis na przycisku", href: "Adres (np. /drops albo https://…)", icon: "Ikona", star: "Wyróżniony, złoty przycisk", on: "Widoczny", save: "Zapisz", saved: "Zapisane", back: "Przywróć domyślne", sure: "Przywrócić przyciski House of Venus? Twoje zmiany znikną po zapisaniu.", bad: "Przycisk bez napisu albo z adresem, którego nie da się otworzyć: popraw go.", auto: "wybiera się sam", off: "Strona jest wyłączona w Admin › Dodatki." },
  en: { title: "Entrance page for Instagram", lead: "Write houseofvenus.pl/ig in your Instagram profile: it leads to a page with the links of the moment. The order is the one you see here; the new pieces and the latest article choose themselves.", copy: "Copy the address", copied: "Address copied", see: "See the page", head: "Title", note: "Sentence under the title", up: "Up", down: "Down", edit: "Change", close: "Close", add: "Add a link", del: "Delete", label: "Words on the button", href: "Address (e.g. /drops or https://…)", icon: "Icon", star: "Highlighted, golden button", on: "Visible", save: "Save", saved: "Saved", back: "Back to default", sure: "Put back the buttons of House of Venus? Your changes go away when you save.", bad: "A button has no words or an address that cannot be opened: correct it.", auto: "chooses itself", off: "The page is off in Admin › Extras." },
  it: { title: "Pagina d'ingresso per Instagram", lead: "Scrivi nel profilo Instagram l'indirizzo houseofvenus.pl/ig: porta a una pagina con i link del momento. L'ordine è quello che vedi qui; i capi nuovi e l'ultimo articolo si scelgono da soli.", copy: "Copia l'indirizzo", copied: "Indirizzo copiato", see: "Guarda la pagina", head: "Titolo", note: "Frase sotto il titolo", up: "Su", down: "Giù", edit: "Cambia", close: "Chiudi", add: "Aggiungi un link", del: "Elimina", label: "Scritta sul pulsante", href: "Indirizzo (per esempio /drops oppure https://…)", icon: "Icona", star: "In evidenza, pulsante dorato", on: "Visibile", save: "Salva", saved: "Salvato", back: "Torna ai predefiniti", sure: "Rimettere i pulsanti di House of Venus? Le tue modifiche spariscono quando salvi.", bad: "Un pulsante è senza scritta o ha un indirizzo che non si apre: correggilo.", auto: "si sceglie da solo", off: "La pagina è spenta in Admin › Extra." },
} as const;

export function LinksCard({ initial, on, ai }: { initial: LinksPage; on: boolean; ai: boolean }) {
  const loc = useLocale(), t = T[adminLang(loc)], house = useTranslations("LinksPage"), toast = useToast(), [v, setV] = useState(initial), [open, setOpen] = useState<string | null>(null), [pending, start] = useTransition();
  const items = v.items, put = (next: LinkItem[]) => setV({ ...v, items: next }), edit = (id: string, x: Partial<LinkItem>) => put(items.map((i) => (i.id === id ? { ...i, ...x } : i)));
  const move = (i: number, j: number) => { if (j < 0 || j >= items.length) return; const n = [...items], [x] = n.splice(i, 1); n.splice(j, 0, x!); put(n); };
  const say = (x: LinkItem) => sayL3(x.label, loc) || (x.text ? house(`i.${x.text}` as "i.shop") : "…");
  const save = () => start(async () => {
    const clean = normalizeLinks(v);
    if (clean.items.length !== items.length || clean.items.some((x) => x.kind === "link" && x.on && (!x.href || (!x.text && !sayL3(x.label, "pl"))))) return toast(t.bad, "error");
    const r = await setSetting("links_page", clean);
    if (r.ok) { setV(clean); toast(t.saved); } else toast(r.error, "error");
  });
  const sq = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg hover:bg-black/5 disabled:opacity-25 dark:hover:bg-white/10";
  return (
    <Card title={t.title} className="mb-6">
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      {!on && <p className="mt-4 rounded-lg bg-amber-500/12 px-4 py-3 text-sm">{t.off}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void navigator.clipboard.writeText("https://houseofvenus.pl/ig").then(() => toast(t.copied), () => undefined)} className={btnGhost}>{t.copy}</button>
        {on && <Link href="/links" className={btnGhost}>{t.see}</Link>}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <L3Field label={t.head} value={v.title} onChange={(title) => setV({ ...v, title })} about="the title of the page with the links of an Instagram profile" max={80} placeholder={{ [loc]: house("title") }} ai={ai} />
        <L3Field label={t.note} value={v.note} onChange={(note) => setV({ ...v, note })} about="a sentence under the title of the page with the links of an Instagram profile" max={240} placeholder={{ [loc]: house("note") }} ai={ai} />
      </div>
      <ul className="mt-6 space-y-2">
        {items.map((x, i) => (
          <li key={x.id} className={cn("rounded-xl border", open === x.id ? "border-[#C6A15B]" : "border-black/10 dark:border-white/12")}>
            <div className="flex flex-wrap items-center gap-x-1 p-2 pl-3 sm:flex-nowrap">
              <input type="checkbox" checked={x.on} onChange={(e) => edit(x.id, { on: e.target.checked })} aria-label={`${t.on}: ${say(x)}`} className="mr-2 h-5 w-5 shrink-0 accent-[#B08D57]" />
              {x.kind === "link" && <Icon name={(x.icon ?? "star") as IconName} className="mr-1 h-5 w-5 shrink-0 text-[#B08D57]" />}
              <span className={cn("min-w-[62%] flex-1 text-sm sm:min-w-0", !x.on && "opacity-50")}><span className="block truncate">{say(x)}{x.star ? " ★" : ""}</span><span className="block truncate text-[13px] text-black/55 dark:text-white/55">{x.kind === "link" ? x.href : t.auto}</span></span>
              <span className="ml-auto flex">
                <button type="button" onClick={() => move(i, i - 1)} disabled={!i} aria-label={`${t.up}: ${say(x)}`} className={sq}>↑</button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label={`${t.down}: ${say(x)}`} className={sq}>↓</button>
                <button type="button" onClick={() => setOpen(open === x.id ? null : x.id)} aria-expanded={open === x.id} className="min-h-11 rounded-lg px-3 text-[13px] underline underline-offset-4">{open === x.id ? t.close : t.edit}</button>
              </span>
            </div>
            {open === x.id && (
              <div className="space-y-4 border-t border-black/10 p-4 dark:border-white/12">
                <L3Field label={t.label} value={x.label} onChange={(label) => edit(x.id, { label })} about="the words on a button of the page with the links of an Instagram profile" max={80} placeholder={x.text ? { [loc]: say({ ...x, label: {} }) } : undefined} ai={ai} />
                {x.kind === "link" && (
                  <>
                    <label className="block text-[13px] font-medium">{t.href}<input value={x.href ?? ""} onChange={(e) => edit(x.id, { href: e.target.value })} maxLength={400} className={`${inputClass} mt-1.5`} /></label>
                    <div><p className="mb-1.5 text-[13px] font-medium">{t.icon}</p><div className="flex flex-wrap gap-1.5">{LINK_ICONS.map((n) => <button key={n} type="button" aria-pressed={x.icon === n} aria-label={n} onClick={() => edit(x.id, { icon: n })} className={cn("flex h-11 w-11 items-center justify-center rounded-lg border", x.icon === n ? "border-[#C6A15B] bg-[#C6A15B]/15" : "border-black/10 dark:border-white/15")}><Icon name={n} className="h-5 w-5" /></button>)}</div></div>
                    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={!!x.star} onChange={(e) => edit(x.id, { star: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {t.star}</label>
                    {!x.text && <button type="button" onClick={() => put(items.filter((y) => y.id !== x.id))} className={btnDanger}>{t.del}</button>}
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
        {items.length < 24 && <button type="button" onClick={() => { const id = `l${Date.now().toString(36)}`; put([...items, { id, kind: "link", on: true, href: "", icon: "star", label: {} }]); setOpen(id); }} className={btnGhost}>{t.add}</button>}
        <button type="button" onClick={() => { if (confirm(t.sure)) { setV(LINKS_DEFAULT); setOpen(null); } }} className={btnGhost}>{t.back}</button>
      </div>
    </Card>
  );
}
