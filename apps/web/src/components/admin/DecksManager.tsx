"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { deleteDeck, saveDeck, setDefaultDeck, type DeckInput } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import type { Deck } from "@/lib/decks";
import { ARCANA, placeholderFor } from "@/lib/tarot";
import { ImageUploader } from "./ImageUploader";
import { useLightbox } from "./Lightbox";
import { useToast } from "./Toaster";
import { useLocale } from "next-intl";
import { CardBack } from "@/components/matrix/TarotReading";
import { btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";
import { SourceBadge } from "./SourceBadge";

const LANGS = ["pl", "en", "it"] as const;
const blank: Deck = { slug: "", name: { pl: "", en: "", it: "" }, description: { pl: "", en: "", it: "" }, cover: null, back: null, cards: {}, builtin: false, active: false, is_default: false, sort: 100 };

/** Tarot decks: default, up to three active, covers, backs and the 22 cards of each. */
export function DecksManager({ decks, d, limit = 3 }: { decks: Deck[]; d: AdminDict; limit?: number }) {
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
            <span className="block text-[10px] text-black/45 dark:text-white/45">{x.builtin ? "22" : Object.keys(x.cards ?? {}).length}/22 {t.cardsCount}</span>
          </button>
        ))}
        <button type="button" onClick={() => setSel("__new")} className={cn("flex aspect-[2/3] w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-xs", sel === "__new" ? "border-[#B08D57] text-[#8A6A33]" : "border-black/20 text-black/50 dark:border-white/20 dark:text-white/50")}>
          <Icon name="plus" className="h-5 w-5" /> {t.newDeck}
        </button>
      </div>
      {current && <DeckForm key={current.slug || "__new"} deck={current} d={d} onCreated={(s) => setSel(s)} />}
    </div>
  );
}

function DeckForm({ deck, d, onCreated }: { deck: Deck; d: AdminDict; onCreated: (slug: string) => void }) {
  const t = d.oracle;
  const router = useRouter();
  const isNew = !deck.slug;
  const lng = useLocale() as "pl" | "en" | "it";
  const [v, setV] = useState<DeckInput>({ slug: deck.slug, name: { ...deck.name }, description: { ...deck.description }, cover: deck.cover, back: deck.back, cards: { ...deck.cards }, active: deck.active || deck.is_default, sort: deck.sort });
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

          {!deck.builtin && (
            <div>
              <p className="mb-3 text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{t.cards} · {Object.keys(v.cards).length}/22</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {ARCANA.map((a) => (
                  <div key={a.n}>
                    <p className="mb-1 truncate text-[10px] text-black/50 dark:text-white/50">{a.numeral} · {a.name.en}</p>
                    <ImageUploader value={one(v.cards[String(a.n)] ?? null)} onChange={(x) => setV({ ...v, cards: Object.fromEntries(Object.entries({ ...v.cards, [String(a.n)]: x[0] ?? "" }).filter(([, u]) => u)) })} folder={`decks/${v.slug || "new"}`} max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "" }} />
                  </div>
                ))}
              </div>
            </div>
          )}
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
        </div>
      </Card>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Card title={t.cover}><ImageUploader value={one(v.cover)} onChange={(x) => setV({ ...v, cover: x[0] ?? null })} folder="decks/covers" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} /></Card>
        <Card title={t.back}>
          <ImageUploader value={one(v.back)} onChange={(x) => setV({ ...v, back: x[0] ?? null })} folder="decks/backs" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} />
          {/* Ready backs of the house + the one drawn in code (no picture). Pick one, then Save. */}
          <p className="mt-4 mb-2 text-xs opacity-60">{BACKS_T.pick[lng]}</p>
          <div className="grid grid-cols-5 gap-2">
            <button type="button" onClick={() => setV({ ...v, back: null })} className={cn("relative aspect-[2/3] overflow-hidden rounded-md border-2", !v.back ? "border-[#B08D57]" : "border-transparent")} title={BACKS_T.drawn[lng]}>
              <CardBack />
              <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[9px] text-white">{BACKS_T.drawn[lng]}</span>
            </button>
            {BACK_PRESETS.map((u, i) => (
              <button key={u} type="button" onClick={() => setV({ ...v, back: u })} className={cn("relative aspect-[2/3] overflow-hidden rounded-md border-2", v.back === u ? "border-[#B08D57]" : "border-transparent")} title={`${BACKS_T.house[lng]} ${i + 1}`}>
                <CardBack src={u} />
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
const BACKS_T = {
  pick: { pl: "Gotowe rewersy (kliknij, potem Zapisz)", en: "Ready backs (click, then Save)", it: "Dorsi pronti (clicca, poi Salva)" },
  drawn: { pl: "Rysowany", en: "Drawn", it: "Disegnato" },
  house: { pl: "Rewers", en: "Back", it: "Dorso" },
} as const;
