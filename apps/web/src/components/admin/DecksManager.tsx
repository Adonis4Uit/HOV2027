"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { deleteDeck, saveDeck, setDefaultDeck, type DeckInput } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { isFull, type Deck } from "@/lib/decks";
import { deckMinor, minorName, RANKS, SUIT, SUITS } from "@/lib/minor";
import { ARCANA, placeholderFor } from "@/lib/tarot";
import { DeckCheck } from "./DeckCheck";
import { DeckSigns } from "./DeckSigns";
import { DeckZip } from "./DeckZip";
import { ImageUploader } from "./ImageUploader";
import { useLightbox } from "./Lightbox";
import { useToast } from "./Toaster";
import { useLocale } from "next-intl";
import { CardBack } from "@/components/matrix/CardBack";
import { OwnInput } from "./OwnInput";
import { btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";
import { SourceBadge } from "./SourceBadge";

const LANGS = ["pl", "en", "it"] as const;
const blank: Deck = { slug: "", name: { pl: "", en: "", it: "" }, description: { pl: "", en: "", it: "" }, cover: null, back: null, cards: {}, builtin: false, active: false, is_default: false, sort: 100 };

/** Tarot decks: default, up to three active, covers, backs and all the cards of each. */
export function DecksManager({ decks, d, limit = 3, patches = {} }: { decks: Deck[]; d: AdminDict; limit?: number; patches?: Record<string, unknown> }) {
  const t = d.oracle;
  const [sel, setSel] = useState<string>(decks[0]?.slug ?? "__new");
  const current = sel === "__new" ? { ...blank, sort: (decks.at(-1)?.sort ?? 10) + 10 } : decks.find((x) => x.slug === sel);
  const activeCount = decks.filter((x) => x.active || x.is_default).length;
  const lang = useLocale() as "pl" | "en" | "it";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-black/60 dark:text-white/60">{t.decksLead} <span className="font-mono">({activeCount}/{limit > 0 ? limit : "∞"})</span></p>
        <LimitPicker limit={limit} savedLabel={d.common.saved} />
      </div>
      <div className="-mx-2 flex gap-3 overflow-x-auto hov-noscrollbar px-2 pt-2 pb-3">
        {decks.map((x) => (
          <button key={x.slug} type="button" onClick={() => setSel(x.slug)} className={cn("w-28 shrink-0 text-left", sel === x.slug ? "" : "opacity-70 hover:opacity-100")}>
            <span className={cn("relative block aspect-[2/3] overflow-hidden rounded-lg bg-[#1A1320] ring-2", sel === x.slug ? "ring-[#B08D57]" : "ring-transparent")}>
              {x.cover && <><Image src={x.cover} alt="" fill sizes="112px" className="object-cover" /><SourceBadge src={x.cover} className="bottom-1 left-1" /></>}
              {x.is_default && <span className="absolute top-1.5 left-1.5 rounded bg-[#B08D57] px-1.5 py-0.5 text-[9px] font-semibold text-black uppercase">{t.isDefault}</span>}
              {!x.is_default && x.active && <span className="absolute top-1.5 left-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />}
            </span>
            <span className="mt-1.5 block truncate text-xs font-medium">{x.name[lang] || x.name.en || x.name.pl || x.slug}</span>
            <span className="block text-[10px] text-black/45 dark:text-white/45">{x.builtin ? (isFull(x) ? "78" : "22") : `${Object.keys(x.cards ?? {}).length}/78`} {t.cardsCount}</span>
          </button>
        ))}
        <button type="button" onClick={() => setSel("__new")} className={cn("flex aspect-[2/3] w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-xs", sel === "__new" ? "border-[#B08D57] text-[#8A6A33]" : "border-black/20 text-black/50 dark:border-white/20 dark:text-white/50")}>
          <Icon name="plus" className="h-5 w-5" /> {t.newDeck}
        </button>
      </div>
      {current && <DeckForm key={current.slug || "__new"} deck={current} d={d} onCreated={(s) => setSel(s)} />}
      {current?.slug && <DeckCheck key={`c-${current.slug}`} deck={current} patches={patches} L={lang} />}
      {current?.slug && <DeckSigns key={`s-${current.slug}`} deck={current} patches={patches} L={lang} />}
    </div>
  );
}

function DeckForm({ deck, d, onCreated }: { deck: Deck; d: AdminDict; onCreated: (slug: string) => void }) {
  const t = d.oracle;
  const router = useRouter();
  const isNew = !deck.slug;
  const lng = useLocale() as "pl" | "en" | "it";
  const [v, setV] = useState<DeckInput>({ slug: deck.slug, name: { ...deck.name }, description: { ...deck.description }, cover: deck.cover, back: deck.back, cards: { ...deck.cards }, titles: { ...(deck.titles ?? {}) }, active: deck.active || deck.is_default, sort: deck.sort });
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const lightbox = useLightbox();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      const text = r.ok ? d.common.saved : r.error === "max_active" ? t.maxActive : `${d.common.error} (${r.error})`;
      setMsg(text);
      toast(text, r.ok ? "ok" : "error");
      if (r.ok) {
        after?.();
        router.refresh();
      }
    });
  const one = (url: string | null) => (url ? [url] : []);
  return (
    <div className="space-y-4">
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <div className="space-y-5">
          {isNew && (
            <Field label={d.cats.slug} help={d.cats.slugHelp}>
              <input value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className={cn(inputClass, "font-mono")} placeholder="noir-deco" />
            </Field>
          )}
          {deck.builtin && <p className="rounded-md bg-[#B08D57]/10 px-3 py-2 text-xs text-[#8A6A33] dark:text-[#C6A15B]">{t.builtinNote}</p>}
          <div className="grid gap-4 sm:grid-cols-3">
            {LANGS.map((l) => (
              <Field key={l} label={`${t.deckName} · ${l.toUpperCase()}`}>
                <input value={v.name[l] ?? ""} onChange={(e) => setV({ ...v, name: { ...v.name, [l]: e.target.value } })} className={inputClass} />
              </Field>
            ))}
            {LANGS.map((l) => (
              <Field key={`d${l}`} label={`${t.deckDesc} · ${l.toUpperCase()}`}>
                <textarea rows={3} value={v.description[l] ?? ""} onChange={(e) => setV({ ...v, description: { ...v.description, [l]: e.target.value } })} className={textareaClass} />
              </Field>
            ))}
          </div>

          {deck.builtin && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8 2xl:grid-cols-11">
              {ARCANA.map((a, k) => {
                const all = ARCANA.map((b) => deck.cards[String(b.n)] || (typeof b.image === "string" ? b.image : b.image.src));
                const src = deck.cards[String(a.n)] || a.image;
                return (
                  <button key={a.n} type="button" onClick={() => lightbox(all, k)} title={`${a.numeral} · ${a.name.en}`} className="group relative aspect-[2/3] cursor-zoom-in overflow-hidden rounded bg-[#1A1320]">
                    <SourceBadge src={src} className="top-1 left-1" />
                    <Image src={src} alt="" fill sizes="(min-width: 1536px) 90px, 120px" placeholder={placeholderFor(src)} className="object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1 pt-3 pb-0.5 text-center font-mono text-[9px] text-white/80 opacity-0 transition group-hover:opacity-100">{a.numeral}</span>
                  </button>
                );
              })}
            </div>
          )}
          {/* The 56 minor cards, when the deck has them: a look at each one, large. */}
          {deck.builtin && isFull(deck) && SUITS.map((x) => { const all = RANKS.map((r) => deckMinor(deck, x, r, null, false)); return (
            <div key={x}>
              <p className="mb-2 text-sm text-black/60 dark:text-white/60">{SUIT[x].name[lng]}</p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8 2xl:grid-cols-11">{RANKS.map((r, k) => { const src = deckMinor(deck, x, r); return <button key={r} type="button" onClick={() => lightbox(all, k)} title={minorName(x, r)[lng]} aria-label={minorName(x, r)[lng]} className="group relative aspect-[2/3] cursor-zoom-in overflow-hidden rounded bg-[#1A1320]"><Image src={src} alt="" fill unoptimized sizes="120px" className="object-cover transition duration-500 group-hover:scale-105" /></button>; })}</div>
            </div>); })}
          {deck.slug === "venus" ? <p className="border-t border-black/10 pt-4 text-xs text-black/55 dark:border-white/10 dark:text-white/55">{NAMES_T.house[lng]}</p> : <CardNames value={v.titles ?? {}} onChange={(titles) => setV({ ...v, titles })} lng={lng} />}
        </div>
      </Card>

      <div className="space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
        <Card title={t.cover}><ImageUploader value={one(v.cover)} onChange={(x) => setV({ ...v, cover: x[0] ?? null })} folder="decks/covers" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} /></Card>
        <Card title={t.back}>
          <ImageUploader value={v.back?.startsWith("#") ? [] : one(v.back)} onChange={(x) => setV({ ...v, back: x[0] ?? null })} folder="decks/backs" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} />
          {/* Ready backs of the house + the one drawn in code (no picture). Pick one, then Save. */}
          <p className="mt-4 mb-2 text-xs opacity-60">{BACKS_T.pick[lng]}</p>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {[...(ownBack(deck.slug) ? [[ownBack(deck.slug), BACKS_T.own[lng]] as const] : []), [null, BACKS_T.stripes[lng]] as const, ["#frame", BACKS_T.frame[lng]] as const, ...BACK_PRESETS.filter((u) => u !== ownBack(deck.slug)).map((u, i) => [u, `${BACKS_T.house[lng]} ${i + 1}`] as const)].map(([u, name]) => (
              <button key={u ?? "stripes"} type="button" aria-pressed={(v.back ?? null) === u} onClick={() => setV({ ...v, back: u })} className="text-left">
                <span className={cn("relative block aspect-[2/3] overflow-hidden rounded-[11px] border-2", (v.back ?? null) === u ? "border-[#B08D57]" : "border-transparent")}><CardBack src={u} /></span>
                <span className="mt-1 block text-[12px] leading-tight">{name}</span>
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              {t.activeDeck}
              <input type="checkbox" checked={v.active} disabled={deck.is_default} onChange={(e) => setV({ ...v, active: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={pending || (isNew && !v.slug)} onClick={() => run(() => saveDeck(v), () => isNew && onCreated(v.slug))} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
              {!isNew && !deck.is_default && <button type="button" disabled={pending} onClick={() => run(() => setDefaultDeck(deck.slug))} className={btnGhost}><Icon name="star" className="h-4 w-4" /> {t.makeDefault}</button>}
              {!isNew && !deck.builtin && !deck.is_default && <button type="button" disabled={pending} onClick={() => confirm(d.common.deleteConfirm) && run(() => deleteDeck(deck.slug))} className={cn(btnGhost, "text-red-700 dark:text-red-300")}><Icon name="trash" className="h-4 w-4" /></button>}
            </div>
            {msg && <p className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
          </div>
        </Card>
      </div>
    </div>
    {!deck.builtin && <DeckZip deck={{ slug: v.slug, cards: v.cards, builtin: false, back: v.back, cover: v.cover }} L={lng} onPublish={async (p) => { const next = { ...v, cards: { ...v.cards, ...p.cards }, back: p.back ?? v.back, cover: p.cover ?? v.cover ?? p.cards["22"] ?? p.cards["1"] ?? null }; setV(next); run(() => saveDeck(next), () => isNew && onCreated(next.slug)); }} />}
    </div>
  );
}

const NAMES_T = {
  title: { pl: "Nazwy kart tej talii", en: "Names of this deck's cards", it: "Nomi delle carte di questo mazzo" },
  lead: { pl: "Nazwa klasyczna jest już w polu: popraw ją albo wyczyść pole, żeby do niej wrócić. Zmiany działają na całej stronie po zapisaniu.", en: "The classic name is already in the field: correct it, or clear the field to go back to it. Changes apply to the whole site once saved.", it: "Il nome classico è già nel campo: correggilo, oppure svuota il campo per rimetterlo. Le modifiche valgono in tutto il sito dopo «Salva»." },
  reset: { pl: "Wróć do nazw klasycznych", en: "Back to the classic names", it: "Torna ai nomi classici" },
  changed: { pl: "zmienione", en: "changed", it: "modificati" },
  house: { pl: "Nazwy kart talii Wenus zmieniasz w zakładce z kartami, obok ich znaczeń.", en: "The names of the Venus deck are edited in the tab with the cards, next to their meanings.", it: "I nomi delle carte del mazzo di Venere si cambiano nella scheda delle carte, accanto ai significati." },
} as const;

/** The names of the 22 cards of a deck, one language at a time; an empty field keeps the classic name. */
function CardNames({ value, onChange, lng }: { value: NonNullable<Deck["titles"]>; onChange: (v: NonNullable<Deck["titles"]>) => void; lng: "pl" | "en" | "it" }) {
  const [l, setL] = useState<(typeof LANGS)[number]>(lng);
  const n = Object.values(value).filter((x) => Object.values(x ?? {}).some((y) => y?.trim())).length;
  return (
    <details className="border-t border-black/10 pt-4 dark:border-white/10" open={n > 0}>
      <summary className="cursor-pointer text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{NAMES_T.title[lng]}{n > 0 && ` · ${n} ${NAMES_T.changed[lng]}`}</summary>
      <p className="mt-2 text-xs text-black/55 dark:text-white/55">{NAMES_T.lead[lng]}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {LANGS.map((x) => <button key={x} type="button" aria-pressed={l === x} onClick={() => setL(x)} className={cn("h-9 rounded-md px-3 text-xs uppercase", l === x ? "bg-[#B08D57] text-black" : "bg-black/5 dark:bg-white/10")}>{x}</button>)}
        </div>
        <button type="button" disabled={!n} onClick={() => onChange({})} className={cn(btnGhost, "disabled:opacity-40")}>↺ {NAMES_T.reset[lng]}</button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ARCANA.map((a) => {
          const k = String(a.n);
          return (
            <label key={a.n} className="flex items-center gap-2">
              <span className="w-9 shrink-0 text-right font-mono text-[11px] text-black/45 dark:text-white/45">{a.numeral}</span>
              <OwnInput value={value[k]?.[l]} base={a.name[l]} maxLength={60} label={`${a.numeral} · ${a.name[l]} · ${l.toUpperCase()}`} onChange={(x) => onChange({ ...value, [k]: { ...value[k], [l]: x } })} />
            </label>
          );
        })}
      </div>
    </details>
  );
}

const LL = { pl: "Aktywne talie na stronie", en: "Active decks on the site", it: "Mazzi attivi sul sito" } as const;
const ALL = { pl: "wszystkie", en: "all", it: "tutti" } as const;

/** How many decks visitors can choose from: 3 by default, more, or all. */
function LimitPicker({ limit, savedLabel }: { limit: number; savedLabel: string }) {
  const loc = useLocale() as keyof typeof LL;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 text-xs text-black/60 dark:text-white/60">
      {LL[loc] ?? LL.en}
      <select
        disabled={pending}
        value={String(limit)}
        onChange={(e) => start(async () => { const r = await setSetting("decks_limit", Number(e.target.value)); toast(r.ok ? savedLabel : r.error, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); })}
        className="h-9 rounded-md border border-black/10 bg-white px-2 text-sm dark:border-white/15 dark:bg-white/5"
      >
        {[3, 4, 5, 6, 7, 8, 10].map((n) => <option key={n} value={n}>{n}{n === 3 ? " ★" : ""}</option>)}
        <option value="0">{ALL[loc] ?? ALL.en}</option>
      </select>
    </label>
  );
}

/** The house's ready card backs (Higgsfield, 21/12/2026), stored in Storage media/gen/decks. */
export const BACK_PRESETS = [
  // The house back: Venus in the centre, the official logo added on top by CardBack («#logo»).
  "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/decks/venus-back-hov.png#logo",
  ...[1, 2, 3].map((n) => `https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/decks/venus-back-${n}.png`),
];
/** The back made for a ready deck: what «its own» brings back. */
const ownBack = (slug: string) => (slug === "venus" ? BACK_PRESETS[0]! : ["angels", "atelier-sketch", "celeste", "noir-deco", "rose-baroque"].includes(slug) ? `/media/decks/${slug}/back.webp` : null);
const BACKS_T = {
  pick: { pl: "Gotowe rewersy (kliknij, potem Zapisz)", en: "Ready backs (click, then Save)", it: "Dorsi pronti (clicca, poi Salva)" },
  own: { pl: "Swój", en: "Its own", it: "Il suo" },
  stripes: { pl: "W paski z ♀", en: "Striped with ♀", it: "A righe con ♀" },
  frame: { pl: "Złota ramka", en: "Gold frame", it: "Cornice d'oro" },
  house: { pl: "Rewers", en: "Back", it: "Dorso" },
} as const;
