"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import type { Features } from "@/lib/features";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { Card } from "./ui";

const T = {
  it: { title: "Cosa cambia quando si sceglie un mazzo", saved: "Salvato", def: "predefinito", now: ["Metodo nuovo", "In tutto il sito restano le carte House of Venus. Il mazzo scelto in cima alla pagina Tarocchi o all'inizio di una lettura vale solo in quella pagina, e mai nelle liste con tutto il mazzo. Chi vuole un altro mazzo ovunque lo sceglie in Account › Impostazioni › Tarocchi."], old: ["Old system method", "Com'era prima: il mazzo scelto in una pagina cambia subito le carte di tutto il sito."] },
  en: { title: "What changes when a deck is chosen", saved: "Saved", def: "default", now: ["New method", "The House of Venus cards stay on the whole site. The deck chosen at the top of the Tarot page or at the start of a reading counts only on that page, and never in the lists with the whole deck. Who wants another deck everywhere chooses it in Account › Settings › Tarot."], old: ["Old system method", "As before: the deck chosen on a page changes the cards of the whole site at once."] },
  pl: { title: "Co się zmienia po wyborze talii", saved: "Zapisano", def: "domyślne", now: ["Nowa metoda", "W całej witrynie zostają karty House of Venus. Talia wybrana na górze strony Tarot lub na początku czytania działa tylko na tej stronie i nigdy na listach z całą talią. Kto chce innej talii wszędzie, wybiera ją w Konto › Ustawienia › Tarot."], old: ["Old system method", "Jak dotąd: talia wybrana na stronie od razu zmienia karty w całej witrynie."] },
} as const;

/** Admin › Oracle › Decks: the new way (default) or the old one (feature `deckOldSystem`). */
export function DeckMode({ features }: { features: Features }) {
  const t = T[(useLocale() as "it") in T ? (useLocale() as "it") : "en"];
  const [old, setOld] = useState(!!features.deckOldSystem), [busy, start] = useTransition(), toast = useToast(), router = useRouter();
  const put = (v: boolean) => start(async () => { const r = await setSetting("features", { ...features, deckOldSystem: v }); if (!r.ok) { toast(r.error, "error"); return; } setOld(v); toast(t.saved); router.refresh(); });
  return (
    <Card title={t.title}>
      <div role="radiogroup" className="grid gap-3 md:grid-cols-2">
        {([[false, t.now], [true, t.old]] as const).map(([v, [name, text]]) => (
          <button key={name} type="button" role="radio" aria-checked={old === v} disabled={busy} onClick={() => old !== v && put(v)} className={cn("rounded-xl border p-4 text-left", old === v ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
            <span className="block text-[15px] font-medium">{name}{!v && <span className="ml-2 text-[12px] font-normal text-[#8a6a2c] dark:text-[#d9bd7c]">{t.def}</span>}</span><span className="mt-1.5 block text-[14px] leading-relaxed text-black/65 dark:text-white/65">{text}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
