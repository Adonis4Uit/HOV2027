"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { MENU_GROUP_KEYS, MENU_GROUPS_DEFAULT, type MenuGroupKey, type MenuGroups } from "@/lib/menu-groups";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

const L = {
  it: { title: "Categorie del menu del telefono", lead: "Come si presentano le categorie del menu del telefono la prima volta: aperte o chiuse. Ogni visitatore può aprirle o chiuderle: se «Ricorda» è acceso, la prossima volta le ritrova come le aveva lasciate.", open: "Aperta", closed: "Chiusa", remember: "Ricorda la scelta di ogni visitatore", rememberHint: "Spento: ogni volta si riparte da queste impostazioni.", save: "Salva", reset: "Torna al predefinito (tutte aperte)", names: { grpOracle: "Astrologia e oracolo", grpBoutique: "Boutique", grpHouse: "Casa e comunità", grpMore: "Altro" } },
  en: { title: "Phone menu categories", lead: "How the categories of the phone menu look the first time: open or closed. Every visitor can open or close them: with «Remember» on, they find them as they left them next time.", open: "Open", closed: "Closed", remember: "Remember each visitor's choice", rememberHint: "Off: every visit starts again from these settings.", save: "Save", reset: "Back to default (all open)", names: { grpOracle: "Astrology and oracle", grpBoutique: "Boutique", grpHouse: "House and community", grpMore: "More" } },
  pl: { title: "Kategorie menu na telefonie", lead: "Jak kategorie menu na telefonie wyglądają za pierwszym razem: otwarte czy zamknięte. Każdy odwiedzający może je otwierać i zamykać: przy włączonym «Zapamiętaj» następnym razem zastanie je tak, jak zostawił.", open: "Otwarta", closed: "Zamknięta", remember: "Zapamiętaj wybór każdego odwiedzającego", rememberHint: "Wyłączone: każda wizyta zaczyna od tych ustawień.", save: "Zapisz", reset: "Przywróć domyślne (wszystkie otwarte)", names: { grpOracle: "Astrologia i wyrocznia", grpBoutique: "Butik", grpHouse: "Dom i społeczność", grpMore: "Więcej" } },
} as const;

export function MenuGroupsEditor({ initial, locale, savedLabel }: { initial: MenuGroups; locale: string; savedLabel: string }) {
  const t = L[locale as keyof typeof L] ?? L.en;
  const [v, setV] = useState<MenuGroups>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const save = (x: MenuGroups) => start(async () => {
    const r = await setSetting("menu_groups", x);
    if (r.ok) { setV(x); toast(savedLabel); router.refresh(); } else toast(r.error, "error");
  });
  const setOpen = (k: MenuGroupKey, o: boolean) => setV((p) => ({ ...p, open: { ...p.open, [k]: o } }));
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-5 grid gap-2">
        {MENU_GROUP_KEYS.map((k) => (
          <div key={k} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 px-4 py-3 dark:border-white/10">
            <span className="min-w-0 text-sm font-medium">{t.names[k]}</span>
            <div className="grid grid-cols-2 overflow-hidden rounded-full border border-black/10 text-xs dark:border-white/10">
              {([true, false] as const).map((o) => (
                <button key={String(o)} type="button" onClick={() => setOpen(k, o)} className={cn("min-w-20 px-4 py-2 whitespace-nowrap transition", v.open[k] === o ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5")}>{o ? t.open : t.closed}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <label className="mt-4 flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={v.remember} onChange={(e) => setV((p) => ({ ...p, remember: e.target.checked }))} className="mt-1 h-4 w-4 accent-[#C6A15B]" />
        <span><span className="block text-sm">{t.remember}</span><span className="block text-xs text-black/50 dark:text-white/50">{t.rememberHint}</span></span>
      </label>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(v)}>{t.save}</button>
        <button type="button" disabled={pending} className={btnGhost} onClick={() => save(MENU_GROUPS_DEFAULT)}>{t.reset}</button>
      </div>
    </Card>
  );
}
