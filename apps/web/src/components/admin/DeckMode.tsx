"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import type { Features } from "@/lib/features";
import { CardBack } from "@/components/matrix/CardBack";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { Card } from "./ui";

const T = {
  it: { title: "Cosa cambia quando si sceglie un mazzo", saved: "Salvato", def: "predefinito", now: ["Metodo nuovo", "In tutto il sito restano le carte House of Venus. Il mazzo scelto in cima alla pagina Tarocchi vale per tutta la stanza dei tarocchi: la pagina, la lista dei 22 Arcani Maggiori e la pagina di ogni carta. Scelto in una lettura, vale solo lì. Gli Arcani Minori restano sempre House of Venus. Chi vuole un altro mazzo ovunque lo sceglie in Account › Impostazioni › Tarocchi."], old: ["Old system method", "Com'era prima: il mazzo scelto in una pagina cambia subito le carte di tutto il sito."] },
  en: { title: "What changes when a deck is chosen", saved: "Saved", def: "default", now: ["New method", "The House of Venus cards stay on the whole site. The deck chosen at the top of the Tarot page holds in the whole tarot room: the page, the list of the 22 Major Arcana and the page of each card. Chosen in a reading, it counts only there. The Minor Arcana always stay House of Venus. Who wants another deck everywhere chooses it in Account › Settings › Tarot."], old: ["Old system method", "As before: the deck chosen on a page changes the cards of the whole site at once."] },
  pl: { title: "Co się zmienia po wyborze talii", saved: "Zapisano", def: "domyślne", now: ["Nowa metoda", "W całej witrynie zostają karty House of Venus. Talia wybrana na górze strony Tarot działa w całym pokoju tarota: na stronie, na liście 22 Arkanów Wielkich i na stronie każdej karty. Wybrana w czytaniu działa tylko tam. Arkana Mniejsze zostają zawsze House of Venus. Kto chce innej talii wszędzie, wybiera ją w Konto › Ustawienia › Tarot."], old: ["Old system method", "Jak dotąd: talia wybrana na stronie od razu zmienia karty w całej witrynie."] },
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

const B = {
  it: { title: "Retro delle carte coperte", lead: "Si vede ovunque ci sia una carta girata: Tarocchi, letture, carta del giorno, home, HOV APP. Il retro di ogni singolo mazzo si sceglie più sotto, nella sua scheda.", own: ["Ogni mazzo il suo", "Venere, Angeli e gli altri usano il retro disegnato per loro. Il mazzo originale del 1909 usa quello a righe con ♀."], stripes: ["A righe con ♀ per tutti", "Lo stesso retro per qualsiasi mazzo."], frame: ["Cornice d'oro per tutti", "Fondo scuro, stelle e cornice d'oro."] },
  en: { title: "Back of the cards face down", lead: "It shows wherever a card lies face down: Tarot, readings, card of the day, home, HOV APP. The back of each single deck is chosen below, in its own form.", own: ["Each deck its own", "Venus, Angels and the others use the back drawn for them. The original 1909 deck uses the striped one with ♀."], stripes: ["Striped with ♀ for all", "The same back for any deck."], frame: ["Gold frame for all", "Dark ground, stars and a gold frame."] },
  pl: { title: "Rewers zakrytych kart", lead: "Widać go wszędzie, gdzie karta leży zakryta: Tarot, czytania, karta dnia, strona główna, HOV APP. Rewers pojedynczej talii wybierasz niżej, w jej formularzu.", own: ["Każda talia swój", "Wenus, Anioły i pozostałe mają rewers narysowany dla nich. Oryginalna talia z 1909 roku używa rewersu w paski z ♀."], stripes: ["W paski z ♀ dla wszystkich", "Ten sam rewers dla każdej talii."], frame: ["Złota ramka dla wszystkich", "Ciemne tło, gwiazdy i złota ramka."] },
} as const;

/** Admin › Oracle › Decks: one back for every deck, or each deck its own (setting `card_back`). */
export function BackMode({ value, own }: { value: "own" | "stripes" | "frame"; /** A deck's own back, as the example. */ own: string | null }) {
  const l = useLocale() as "it", t = B[l in B ? l : "en"], w = T[l in T ? l : "en"];
  const [cur, setCur] = useState(value), [busy, start] = useTransition(), toast = useToast(), router = useRouter();
  const put = (v: typeof value) => start(async () => { const r = await setSetting("card_back", v); if (!r.ok) { toast(r.error, "error"); return; } setCur(v); toast(w.saved); router.refresh(); });
  return (
    <Card title={t.title}>
      <p className="mb-4 max-w-3xl text-[14px] leading-relaxed text-black/65 dark:text-white/65">{t.lead}</p>
      <div role="radiogroup" className="grid gap-3 md:grid-cols-3">
        {(["own", "stripes", "frame"] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={cur === v} disabled={busy} onClick={() => cur !== v && put(v)} className={cn("flex items-start gap-4 rounded-xl border p-4 text-left", cur === v ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
            <span className="relative block aspect-[2/3] w-16 shrink-0"><CardBack src={v === "own" ? own : v === "frame" ? "#frame" : null} className="rounded-md" /></span>
            <span className="min-w-0"><span className="block text-[15px] font-medium">{t[v][0]}{v === "own" && <span className="ml-2 text-[12px] font-normal text-[#8a6a2c] dark:text-[#d9bd7c]">{w.def}</span>}</span><span className="mt-1.5 block text-[14px] leading-relaxed text-black/65 dark:text-white/65">{t[v][1]}</span></span>
          </button>
        ))}
      </div>
    </Card>
  );
}
