"use client";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { saveMaster } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { Master } from "@/lib/master";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  it: { mineT: "Nascondile anche a me (super admin)", mineH: "Spenta: tu vedi sempre tutte le sezioni (quelle nascoste agli altri hanno un segno). Accesa: le sezioni spente spariscono anche per te; questa pagina resta sempre.", auto: "Ogni interruttore si salva da solo.", privT: "Modalità privata per gli altri amministratori", privH: "Accesa: anche gli altri possono creare immagini e prompt privati (che vedono solo loro e tu). Spenta: solo tu vedi il lucchetto «Privato» e la cartella privata; gli altri non possono creare niente di privato. Le cose private degli altri non sono mai visibili agli altri amministratori.", title: "Opzioni master", lead: "Le vedi solo tu (account super amministratore). Qui scegli quali sezioni della dashboard spariscono per tutti gli altri: non le vedono nel menu e, se aprono l'indirizzo, tornano alla panoramica. Tu le vedi sempre (con il segno «nascosta»).", menu: "Sezioni della dashboard", hint: "Spento = nascosta a tutti tranne te.", on: "Visibile", off: "Nascosta", search: "Cerca una sezione", all: "Mostra tutte", ai: "Spegni tutta l'IA (Venus Mini e Studio)", save: "Salva", saved: "Salvato", roles: "Chi la vedeva", soon: "Prossimamente qui: la mega dashboard del super amministratore.", count: "nascoste" },
  en: { mineT: "Hide them from me too (super admin)", mineH: "Off: you always see every section (the ones hidden from the others are marked). On: the switched-off sections disappear for you too; this page always stays.", auto: "Every switch saves by itself.", privT: "Private mode for the other admins", privH: "On: the others can also create private images and prompts (seen only by them and you). Off: only you see the «Private» lock and the private vault; the others can create nothing private. Private things are never visible to other admins.", title: "Master options", lead: "Only you see them (super admin account). Choose which dashboard sections disappear for everyone else: they don't see them in the menu and, if they open the address, they go back to the overview. You always see them (marked «hidden»).", menu: "Dashboard sections", hint: "Off = hidden from everyone but you.", on: "Visible", off: "Hidden", search: "Find a section", all: "Show all", ai: "Turn off all the AI (Venus Mini and Studio)", save: "Save", saved: "Saved", roles: "Who saw it", soon: "Coming here: the super admin's big dashboard.", count: "hidden" },
  pl: { mineT: "Ukryj je także przede mną (super admin)", mineH: "Wyłączone: zawsze widzisz wszystkie sekcje (ukryte przed innymi są oznaczone). Włączone: wyłączone sekcje znikają także dla ciebie; ta strona zostaje zawsze.", auto: "Każdy przełącznik zapisuje się sam.", privT: "Tryb prywatny dla innych administratorów", privH: "Włączony: inni też mogą tworzyć prywatne obrazy i opisy (widzą je tylko oni i ty). Wyłączony: tylko ty widzisz kłódkę «Prywatne» i sejf; inni nie mogą tworzyć niczego prywatnego. Prywatne rzeczy nigdy nie są widoczne dla innych administratorów.", title: "Opcje master", lead: "Widzisz je tylko ty (konto super administratora). Wybierz, które sekcje panelu znikają dla wszystkich innych: nie widzą ich w menu, a jeśli otworzą adres, wracają do podsumowania. Ty widzisz je zawsze (z oznaczeniem «ukryta»).", menu: "Sekcje panelu", hint: "Wyłączone = ukryte dla wszystkich oprócz ciebie.", on: "Widoczna", off: "Ukryta", search: "Szukaj sekcji", all: "Pokaż wszystkie", ai: "Wyłącz całe AI (Venus Mini i Studio)", save: "Zapisz", saved: "Zapisano", roles: "Kto ją widział", soon: "Wkrótce tutaj: wielki panel super administratora.", count: "ukryte" },
};

export function MasterOptions({ initial, sections }: { initial: Master; sections: { k: string; name: string; roles: string[] }[] }) {
  const lc = useLocale();
  const t = T[(lc in T ? lc : "en") as keyof typeof T];
  const toast = useToast();
  const router = useRouter();
  const [off, setOff] = useState<string[]>(initial.off);
  const [priv, setPriv] = useState(initial.priv);
  const [mine, setMine] = useState(!!initial.mine);
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const list = useMemo(() => sections.filter((s) => !q.trim() || `${s.name} ${s.k}`.toLowerCase().includes(q.trim().toLowerCase())), [sections, q]);
  // Every switch saves at once (before, nothing was stored until «Save» at the bottom was pressed).
  const save = (v = off, p = priv, mn = mine) =>
    start(async () => {
      const r = await saveMaster({ off: v, priv: p, mine: mn });
      if (r.ok) {
        toast(t.saved, "ok");
        router.refresh();
      } else toast(r.error, "error");
    });
  const put = (v: string[]) => { setOff(v); save(v); };
  const tog = (k: string) => put(off.includes(k) ? off.filter((x) => x !== k) : [...off, k]);
  return (
    <div className="space-y-6">
      <header>
        <p className="text-[11px] tracking-[0.25em] text-[#C6A15B] uppercase">Super admin</p>
        <h1 className="font-display mt-1 text-3xl">{t.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-black/60 dark:text-white/60">{t.lead}</p>
      </header>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg">{t.menu}</h2>
            <p className="text-xs text-black/55 dark:text-white/55">{t.hint} · {off.length} {t.count} · {t.auto}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => put(Array.from(new Set([...off, "ai", "aistudio"])))}>{t.ai}</button>
            <button type="button" className={btnGhost} onClick={() => put([])}>{t.all}</button>
          </div>
        </div>
        <input className={cn(inputClass, "mt-4")} placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {list.map((s) => {
            const hid = off.includes(s.k);
            return (
              <li key={s.k}>
                <button type="button" onClick={() => tog(s.k)} aria-pressed={!hid} className={cn("flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition", hid ? "border-red-300/60 bg-red-50/60 dark:border-red-400/30 dark:bg-red-950/20" : "border-black/10 dark:border-white/10")}>
                  <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", hid ? "bg-black/20 dark:bg-white/20" : "bg-[#C6A15B]")}>
                    <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", hid ? "left-0.5" : "left-[22px]")} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{s.name}</span>
                    <span className="block truncate text-[11px] text-black/45 dark:text-white/45">{t.roles}: {s.roles.join(", ")}</span>
                  </span>
                  <span className={cn("shrink-0 text-[11px]", hid ? "text-red-700 dark:text-red-300" : "text-black/50 dark:text-white/50")}>{hid ? t.off : t.on}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-5">
          <button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{pending ? "…" : t.save}</button>
        </div>
      </Card>
      <Card>
        <button type="button" onClick={() => { setMine(!mine); save(off, priv, !mine); }} aria-pressed={mine} className="flex w-full items-start gap-3 text-left">
          <span className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition", mine ? "bg-[#C6A15B]" : "bg-black/20 dark:bg-white/20")}>
            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", mine ? "left-[22px]" : "left-0.5")} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium">{t.mineT}</span>
            <span className="mt-1 block text-xs text-black/55 dark:text-white/55">{t.mineH}</span>
          </span>
        </button>
      </Card>
      <Card>
        <button type="button" onClick={() => { setPriv(!priv); save(off, !priv); }} aria-pressed={priv} className="flex w-full items-start gap-3 text-left">
          <span className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition", priv ? "bg-[#C6A15B]" : "bg-black/20 dark:bg-white/20")}>
            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", priv ? "left-[22px]" : "left-0.5")} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium">{t.privT}</span>
            <span className="mt-1 block text-xs text-black/55 dark:text-white/55">{t.privH}</span>
          </span>
        </button>
        <div className="mt-4"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{pending ? "…" : t.save}</button></div>
      </Card>
      <p className="text-xs text-black/45 dark:text-white/45">{t.soon}</p>
    </div>
  );
}
