"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { HELP_DEFAULT, HELP_ICONS, normalizeHelp, type HelpCat, type HelpItem, type HelpSettings, type L3 } from "@/lib/help";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

type Lang = keyof L3;
const W = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const T = {
  intro: W("Wstęp nad wyszukiwarką", "Intro above the search", "Introduzione sopra la ricerca"),
  contact: W("Pokaż ramkę kontaktu na dole", "Show the contact box at the bottom", "Mostra il riquadro contatti in fondo"),
  cats: W("Grupy", "Groups", "Gruppi"),
  addCat: W("Dodaj grupę", "Add a group", "Aggiungi un gruppo"),
  addQ: W("Dodaj pytanie", "Add a question", "Aggiungi una domanda"),
  title: W("Nazwa grupy", "Group name", "Nome del gruppo"),
  q: W("Pytanie", "Question", "Domanda"),
  a: W("Odpowiedź", "Answer", "Risposta"),
  visible: W("Widoczne", "Visible", "Visibile"),
  del: W("Usuń (kliknij dwa razy)", "Delete (click twice)", "Elimina (clic due volte)"),
  save: W("Zapisz", "Save", "Salva"),
  saved: W("Zapisano", "Saved", "Salvato"),
  missing: W("brak tłumaczenia", "translation missing", "traduzione mancante"),
  reset: W("Przywróć przykładowe pytania (kliknij dwa razy)", "Restore the sample questions (click twice)", "Ripristina le domande di esempio (clic due volte)"),
  open: W("Otwórz stronę", "Open the page", "Apri la pagina"),
  icon: W("Ikona", "Icon", "Icona"),
};
const id = () => Math.random().toString(36).slice(2, 9);
const empty = (): L3 => ({ pl: "", en: "", it: "" });

export function HelpManager({ initial }: { initial: HelpSettings }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en";
  const [h, setH] = useState(initial);
  const [lang, setLang] = useState<Lang>(l);
  const [cur, setCur] = useState(initial.cats[0]?.id ?? "");
  const [arm, setArm] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const cat = h.cats.find((c) => c.id === cur);
  const twice = (key: string, fn: () => void) => (arm === key ? (fn(), setArm("")) : (setArm(key), setTimeout(() => setArm(""), 2500)));
  const setCat = (fn: (c: HelpCat) => HelpCat) => setH((o) => ({ ...o, cats: o.cats.map((c) => (c.id === cur ? fn(c) : c)) }));
  const setItem = (iid: string, fn: (i: HelpItem) => HelpItem) => setCat((c) => ({ ...c, items: c.items.map((i) => (i.id === iid ? fn(i) : i)) }));
  const move = <T,>(arr: T[], i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return arr;
    const n = [...arr];
    [n[i], n[j]] = [n[j]!, n[i]!];
    return n;
  };
  const miss = (v: L3) => (["pl", "en", "it"] as const).filter((x) => !v[x].trim());
  const save = () =>
    start(async () => {
      const r = await setSetting("help", normalizeHelp(h));
      toast(r.ok ? T.saved[l] : r.error ?? "error", r.ok ? "ok" : "error");
    });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {(["pl", "en", "it"] as const).map((x) => (
          <button key={x} type="button" onClick={() => setLang(x)} className={cn("h-8 rounded-full px-3 text-xs uppercase", lang === x ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{x}</button>
        ))}
        <a href={`/${lang}/help`} target="_blank" rel="noreferrer" className={cn(btnGhost, "ml-auto")}>{T.open[l]} ↗</a>
        <button type="button" className={btnPrimary} disabled={pending} onClick={save}>{T.save[l]}</button>
      </div>
      <Card>
        <label className="block">
          <span className={labelClass}>{T.intro[l]} · {lang}</span>
          <textarea className={textareaClass} rows={2} value={h.intro[lang]} onChange={(e) => setH({ ...h, intro: { ...h.intro, [lang]: e.target.value } })} />
        </label>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={h.contact} onChange={(e) => setH({ ...h, contact: e.target.checked })} />{T.contact[l]}</label>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card title={T.cats[l]}>
          <ul className="space-y-1">
            {h.cats.map((c, i) => (
              <li key={c.id} className={cn("flex items-center gap-2 rounded-md px-2 py-2", c.id === cur ? "bg-[#7A1E4E]/10" : "hover:bg-black/5 dark:hover:bg-white/5")}>
                <Icon name={c.icon as IconName} className="h-4 w-4 shrink-0" />
                <button type="button" onClick={() => setCur(c.id)} className={cn("flex-1 truncate text-left text-sm", !c.on && "line-through opacity-50")}>{c.title[lang] || c.title.en || "—"} <span className="text-xs opacity-50">({c.items.length})</span></button>
                <button type="button" onClick={() => setH({ ...h, cats: move(h.cats, i, -1) })} className="px-1 text-xs">▲</button>
                <button type="button" onClick={() => setH({ ...h, cats: move(h.cats, i, 1) })} className="px-1 text-xs">▼</button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={cn(btnGhost, "mt-3 w-full")}
            onClick={() => {
              const c: HelpCat = { id: id(), on: true, icon: "star", title: empty(), items: [] };
              setH({ ...h, cats: [...h.cats, c] });
              setCur(c.id);
            }}
          >
            <Icon name="plus" className="h-4 w-4" /> {T.addCat[l]}
          </button>
          <button type="button" className={cn(btnDanger, "mt-4 w-full text-xs")} onClick={() => twice("reset", () => { setH(HELP_DEFAULT); setCur(HELP_DEFAULT.cats[0]!.id); })}>
            {arm === "reset" ? "✓ ?" : T.reset[l]}
          </button>
        </Card>
        {cat && (
          <Card>
            <div className="grid gap-4 md:grid-cols-[1fr_auto]">
              <label className="block">
                <span className={labelClass}>{T.title[l]} · {lang}</span>
                <input className={inputClass} value={cat.title[lang]} onChange={(e) => setCat((c) => ({ ...c, title: { ...c.title, [lang]: e.target.value } }))} />
              </label>
              <div className="flex items-end gap-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cat.on} onChange={(e) => setCat((c) => ({ ...c, on: e.target.checked }))} />{T.visible[l]}</label>
                <button type="button" className={btnDanger} onClick={() => twice(`c${cat.id}`, () => { setH({ ...h, cats: h.cats.filter((c) => c.id !== cat.id) }); setCur(h.cats.find((c) => c.id !== cat.id)?.id ?? ""); })}>
                  <Icon name="trash" className="h-4 w-4" />{arm === `c${cat.id}` ? "?" : ""}
                </button>
              </div>
            </div>
            <div className="mt-3">
              <span className={labelClass}>{T.icon[l]}</span>
              <div className="flex flex-wrap gap-1">
                {HELP_ICONS.map((ic) => (
                  <button key={ic} type="button" onClick={() => setCat((c) => ({ ...c, icon: ic }))} className={cn("flex h-9 w-9 items-center justify-center rounded-md border", cat.icon === ic ? "border-[#7A1E4E] bg-[#7A1E4E]/10" : "border-black/10 dark:border-white/15")}>
                    <Icon name={ic as IconName} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
            <ul className="mt-6 space-y-4">
              {cat.items.map((it, i) => (
                <li key={it.id} className={cn("rounded-lg border border-black/10 p-4 dark:border-white/15", !it.on && "opacity-60")}>
                  <div className="mb-2 flex items-center gap-2 text-xs">
                    <span className="font-mono opacity-50">#{it.id}</span>
                    {miss({ pl: it.q.pl && it.a.pl, en: it.q.en && it.a.en, it: it.q.it && it.a.it } as L3).length > 0 && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300">{T.missing[l]}: {miss({ pl: it.q.pl && it.a.pl, en: it.q.en && it.a.en, it: it.q.it && it.a.it } as L3).join(", ")}</span>
                    )}
                    <span className="ml-auto flex items-center gap-1">
                      <label className="mr-2 flex items-center gap-1"><input type="checkbox" checked={it.on} onChange={(e) => setItem(it.id, (x) => ({ ...x, on: e.target.checked }))} />{T.visible[l]}</label>
                      <button type="button" className="px-2" onClick={() => setCat((c) => ({ ...c, items: move(c.items, i, -1) }))}>▲</button>
                      <button type="button" className="px-2" onClick={() => setCat((c) => ({ ...c, items: move(c.items, i, 1) }))}>▼</button>
                      <button type="button" className="px-2 text-red-600" title={T.del[l]} onClick={() => twice(it.id, () => setCat((c) => ({ ...c, items: c.items.filter((x) => x.id !== it.id) })))}>{arm === it.id ? "?" : "✕"}</button>
                    </span>
                  </div>
                  <label className="block">
                    <span className={labelClass}>{T.q[l]} · {lang}</span>
                    <input className={inputClass} value={it.q[lang]} onChange={(e) => setItem(it.id, (x) => ({ ...x, q: { ...x.q, [lang]: e.target.value } }))} />
                  </label>
                  <label className="mt-2 block">
                    <span className={labelClass}>{T.a[l]} · {lang}</span>
                    <textarea className={textareaClass} rows={3} value={it.a[lang]} onChange={(e) => setItem(it.id, (x) => ({ ...x, a: { ...x.a, [lang]: e.target.value } }))} />
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" className={cn(btnGhost, "mt-4")} onClick={() => setCat((c) => ({ ...c, items: [...c.items, { id: id(), on: true, q: empty(), a: empty() }] }))}>
              <Icon name="plus" className="h-4 w-4" /> {T.addQ[l]}
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}
