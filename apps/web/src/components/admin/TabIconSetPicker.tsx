"use client";
import { useState, useTransition } from "react";
import { TAB_KEYS, TAB_SETS, TabIcon, type TabSet } from "@/components/icons/TabIcons";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnPrimary, Card } from "./ui";

const L = {
  it: { title: "Set di icone del menu in basso", lead: "Scegli lo stile delle icone che vedono tutti. Un'icona caricata o scelta per una singola scheda (qui sopra) ha la precedenza sul set.", save: "Usa questo set", names: { classic: "Classico", celeste: "Celeste", deco: "Déco", solid: "Pieno", orbit: "Orbita", duo: "Duotono oro", gold: "Gioielli d'oro", enamel: "Smalto celeste", onyx: "Onice e oro", pearl: "Madreperla", thread: "Ricamo d'oro", cameo: "Cammei", gem: "Gemme", powder: "Cipria 3D" } },
  en: { title: "Bottom menu icon set", lead: "Choose the icon style everyone sees. An icon uploaded or chosen for a single tab (above) wins over the set.", save: "Use this set", names: { classic: "Classic", celeste: "Celeste", deco: "Deco", solid: "Solid", orbit: "Orbit", duo: "Gold duotone", gold: "Gold charms", enamel: "Celestial enamel", onyx: "Onyx & gold", pearl: "Mother-of-pearl", thread: "Gold embroidery", cameo: "Cameos", gem: "Gemstones", powder: "Powder 3D" } },
  pl: { title: "Zestaw ikon dolnego menu", lead: "Wybierz styl ikon, który widzą wszyscy. Ikona wgrana lub wybrana dla pojedynczej zakładki (wyżej) ma pierwszeństwo przed zestawem.", save: "Użyj tego zestawu", names: { classic: "Klasyczny", celeste: "Celeste", deco: "Deco", solid: "Pełny", orbit: "Orbita", duo: "Złoty duoton", gold: "Złote zawieszki", enamel: "Niebiańska emalia", onyx: "Onyks i złoto", pearl: "Masa perłowa", thread: "Złoty haft", cameo: "Kamee", gem: "Klejnoty", powder: "Pudrowe 3D" } },
} as const;

export function TabIconSetPicker({ initial, locale, savedLabel }: { initial: TabSet; locale: string; savedLabel: string }) {
  const t = L[locale as keyof typeof L] ?? L.en;
  const [set, setSet] = useState<TabSet>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {TAB_SETS.map((s) => (
          <button key={s} type="button" onClick={() => setSet(s)} className={cn("rounded-xl border p-4 text-left transition", set === s ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
            <span className="text-sm font-medium">{t.names[s]}</span>
            <span className="mt-3 flex justify-between text-[#17151A] dark:text-[#EDE8E0]">
              {TAB_KEYS.map((k) => <TabIcon key={k} set={s} name={k} className="h-6 w-6" />)}
            </span>
          </button>
        ))}
      </div>
      <button type="button" disabled={pending || set === initial} className={cn(btnPrimary, "mt-5")} onClick={() => start(async () => { try { const r = await setSetting("bottom_icon_set", set); if (r.ok) { toast(savedLabel); router.refresh(); } else toast(r.error, "error"); } catch { toast("Retry in a moment (the site was updating).", "error"); } })}>{t.save}</button>
    </Card>
  );
}
