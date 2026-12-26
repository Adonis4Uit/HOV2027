"use client";
import { useLocale } from "next-intl";
import type { TarotRooms } from "@/lib/tarot-rooms";
import { ClassicEditor } from "./ClassicEditor";
import { LoreEditor } from "./LoreEditor";
import { SheetRoomsEditor } from "./SheetRoomsEditor";
import { SHEET_DEFAULT, type SheetRooms } from "@/lib/sheet";
import { TarotRoomsEditor } from "./TarotRoomsEditor";
import { MinorEditor, type MinorBase } from "./MinorEditor";
import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { saveContent } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { NUMBERS } from "@/lib/numbers";
import { CHAKRA_NAME, ENERGY_DEFAULT, ENERGY_FIELDS } from "@/lib/energies";
import { ARCANA, placeholderFor, type Lang } from "@/lib/tarot";
import type { Deck } from "@/lib/decks";
import { DecksManager } from "./DecksManager";
import { BackMode, DeckMode } from "./DeckMode";
import type { Features } from "@/lib/features";
import { ImageUploader } from "./ImageUploader";
import { ZoomButton } from "./Lightbox";
import { btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";
import { SourceBadge } from "./SourceBadge";

const LANGS: Lang[] = ["pl", "en", "it"];
type T = Record<Lang, string>;
type Patch = Record<string, unknown>;

export const OTABS = ["rooms", "decks", "tarot", "minor", "classic", "sheets", "lore", "numbers", "energies", "matrix"] as const;
export type OTab = (typeof OTABS)[number];

const NEW_TABS: Record<"rooms" | "classic" | "sheets" | "lore", T> = { sheets: { pl: "Czytania", en: "Readings", it: "Letture" }, lore: { pl: "Teksty czytań", en: "Texts of the readings", it: "Testi delle letture" }, rooms: { pl: "Pokoje i rozkłady", en: "Rooms and spreads", it: "Sale e stese" }, classic: { pl: "Teksty klasyczne", en: "Classic texts", it: "Testi classici" } };

/** Venus Tarot and numbers: images, names and meanings in three languages, over the built-in texts. */
export function OracleEditor({ patches, d, decks, decksLimit = 3, minor, rooms, features, cardBack = "own", only, sheets = SHEET_DEFAULT }: { /** Rooms of numerology and Matrix. */ sheets?: SheetRooms; /** Only these tabs (Admin › Astro, Num, Matrix & Tarot). */ only?: readonly OTab[]; cardBack?: "own" | "stripes" | "frame"; /** Options of the two reading rooms. */ rooms: TarotRooms; features?: Features; /** Built-in texts of the 56 minor arcana. */ minor: MinorBase; patches: Record<string, Patch>; d: AdminDict; decks: Deck[]; decksLimit?: number }) {
  const t = d.oracle, L = useLocale() as Lang;
  const tabs = only ?? OTABS, [tab, setTab] = useState<OTab>(tabs[0]!);
  // A link can open one tab: ?tab=decks.
  useEffect(() => { const k = new URLSearchParams(window.location.search).get("tab") as OTab | null; if (k && (only ?? OTABS).includes(k)) setTab(k); }, [only]);
  // ?tab=<name> (admin search): open that tab.
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("tab");
    if (k && (tabs as readonly string[]).includes(k)) setTab(k as OTab);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [card, setCard] = useState(1);
  const [num, setNum] = useState(6);
  const [en, setEn] = useState(1);
  return (
    <div className="space-y-4">
      <div className="hov-scroll-x flex gap-1 rounded-full bg-black/5 p-1 text-sm sm:w-fit sm:flex-wrap sm:rounded-3xl dark:bg-white/10">
        {tabs.map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("flex-1 shrink-0 rounded-full px-3 py-1.5 whitespace-nowrap transition sm:flex-none sm:px-4", tab === k ? "bg-white shadow-sm dark:bg-[#2A272E]" : "text-black/55 dark:text-white/55")}>{k === "rooms" || k === "classic" || k === "sheets" || k === "lore" ? NEW_TABS[k][L] : t[k]}</button>
        ))}
      </div>

      {tab === "decks" && <>{features && <DeckMode features={features} />}<BackMode value={cardBack} own={decks.find((x) => x.is_default)?.back ?? null} /><DecksManager decks={decks} d={d} limit={decksLimit} patches={patches} /></>}

      {tab === "tarot" && (
        <>
          <div className="-mx-2 flex gap-2 overflow-x-auto hov-noscrollbar px-2 pt-2 pb-3" data-lenis-prevent>
            {ARCANA.map((a) => {
              const p = patches[`tarot.${a.n}`];
              const img = (p?.image as string) || a.image;
              return (
                <button key={a.n} type="button" onClick={() => setCard(a.n)} className={cn("relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-md ring-2 transition", card === a.n ? "ring-[#B08D57]" : "ring-transparent opacity-70 hover:opacity-100")}>
                  <Image src={img} alt="" fill sizes="64px" placeholder={placeholderFor(img)} className="object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/60 font-mono text-[9px] text-white">{a.numeral}</span>
                  {p && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#C6A15B]" />}
                </button>
              );
            })}
          </div>
          <TarotForm key={card} n={card} patch={patches[`tarot.${card}`] ?? {}} d={d} />
        </>
      )}

      {tab === "rooms" && <TarotRoomsEditor initial={rooms} />}
      {tab === "sheets" && <SheetRoomsEditor initial={sheets} />}
      {tab === "lore" && <LoreEditor patches={patches} />}
      {tab === "classic" && <ClassicEditor patches={patches} />}
      {tab === "minor" && <MinorEditor patches={patches} base={minor} d={d} />}

      {tab === "numbers" && (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.keys(NUMBERS).map((k) => (
              <button key={k} type="button" onClick={() => setNum(Number(k))} className={cn("relative h-11 w-11 rounded-full border font-display text-lg transition", num === Number(k) ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                {k}
                {patches[`number.${k}`] && <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-[#C6A15B]" />}
              </button>
            ))}
          </div>
          <NumberForm key={num} n={num} patch={patches[`number.${num}`] ?? {}} d={d} />
        </>
      )}

      {tab === "energies" && (
        <>
          <p className="text-sm text-black/60 dark:text-white/60">{t.energiesLead}</p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 22 }, (_, i) => i + 1).map((k) => (
              <button key={k} type="button" onClick={() => setEn(k)} className={cn("relative h-11 w-11 rounded-full border font-display text-lg transition", en === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                {k}
                {patches[`energy.${k}`] && <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-[#C6A15B]" />}
              </button>
            ))}
          </div>
          <EnergyForm key={en} n={en} patch={patches[`energy.${en}`] ?? {}} d={d} />
        </>
      )}

      {tab === "matrix" && (
        <Card>
          <p className="text-sm leading-relaxed text-black/65 dark:text-white/65">{t.matrixHelp}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Matrix", "Tarot", "Numerology", "Readings"].map((ns) => (
              <Link key={ns} href={`/admin/content?ns=${ns}`} className={btnGhost}><Icon name="edit" className="h-4 w-4" /> {ns}</Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function useSave(key: string, d: AdminDict) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const save = (value: Patch | null) =>
    start(async () => {
      const r = await saveContent(key, value);
      setMsg(r.ok ? d.common.saved : `${d.common.error} (${r.error})`);
      if (r.ok) router.refresh();
    });
  return { pending, msg, save };
}

/** Keeps only the languages that differ from the built-in text. */
const diff = (base: T, v: T) => {
  const o: Partial<T> = {};
  for (const l of LANGS) if (v[l].trim() && v[l].trim() !== base[l]) o[l] = v[l].trim();
  return Object.keys(o).length ? o : undefined;
};
const pick = (base: T, p: unknown): T => ({ ...base, ...((p as Partial<T>) ?? {}) });

function TarotForm({ n, patch, d }: { n: number; patch: Patch; d: AdminDict }) {
  const t = d.oracle;
  const a = ARCANA[n - 1]!;
  const { pending, msg, save } = useSave(`tarot.${n}`, d);
  const [image, setImage] = useState<string[]>(patch.image ? [patch.image as string] : []);
  const [v, setV] = useState({
    name: pick(a.name, patch.name),
    title: pick(a.title, patch.title),
    style: pick(a.style, patch.style),
    shadow: pick(a.shadow, patch.shadow),
    keywords: Object.fromEntries(LANGS.map((l) => [l, ((patch.keywords as Record<Lang, string[]>)?.[l] ?? a.keywords[l]).join(", ")])) as T,
  });
  const field = (k: "name" | "title" | "style" | "shadow" | "keywords", l: Lang, multiline = false) => {
    const base = k === "keywords" ? a.keywords[l].join(", ") : a[k][l];
    const P = { value: v[k][l], placeholder: base, onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: { ...v[k], [l]: e.target.value } }) };
    return multiline ? <textarea rows={3} {...P} className={textareaClass} /> : <input {...P} className={inputClass} />;
  };
  const submit = () => {
    const kw: Partial<Record<Lang, string[]>> = {};
    for (const l of LANGS) {
      const list = v.keywords[l].split(",").map((x) => x.trim()).filter(Boolean);
      if (list.join(", ") !== a.keywords[l].join(", ") && list.length) kw[l] = list.slice(0, 3);
    }
    const out: Patch = {};
    if (image[0]) out.image = image[0];
    for (const k of ["name", "title", "style", "shadow"] as const) {
      const x = diff(a[k], v[k]);
      if (x) out[k] = x;
    }
    if (Object.keys(kw).length) out.keywords = kw;
    save(Object.keys(out).length ? out : null);
  };
  return (
    <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
      <Card title={`${a.numeral} · ${t.image}`}>
        <div className="relative mx-auto mb-4 aspect-[2/3] w-40 overflow-hidden rounded-lg">
          <SourceBadge src={image[0] || a.image} />
          <Image src={image[0] || a.image} alt="" fill sizes="160px" placeholder={placeholderFor(image[0] || a.image)} className="object-cover" />
          <ZoomButton images={[image[0] || a.image]} className="absolute top-2 right-2" />
        </div>
        <ImageUploader value={image} onChange={setImage} folder="tarot" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} />
      </Card>
      <Card>
        <div className="space-y-6">
          {LANGS.map((l) => (
            <fieldset key={l} className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-xs font-semibold tracking-wider uppercase">{l}</legend>
              <Field label={t.name}>{field("name", l)}</Field>
              <Field label={t.cardTitle}>{field("title", l)}</Field>
              <Field label={t.style} className="sm:col-span-2">{field("style", l, true)}</Field>
              <Field label={t.shadow}>{field("shadow", l)}</Field>
              <Field label={t.keywords}>{field("keywords", l)}</Field>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pending} onClick={submit} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
            {Object.keys(patch).length > 0 && <button type="button" disabled={pending} onClick={() => save(null)} className={btnGhost}>{t.resetAll}</button>}
            {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
          </div>
        </div>
      </Card>
    </div>
  );
}

function NumberForm({ n, patch, d }: { n: number; patch: Patch; d: AdminDict }) {
  const t = d.oracle;
  const base = NUMBERS[n]!;
  const { pending, msg, save } = useSave(`number.${n}`, d);
  const [v, setV] = useState({ title: pick(base.title, patch.title), essence: pick(base.essence, patch.essence), style: pick(base.style, patch.style) });
  const labels = { title: t.numTitle, essence: t.essence, style: t.style };
  return (
    <Card title={`${n}`}>
      <div className="space-y-6">
        {LANGS.map((l) => (
          <fieldset key={l} className="grid gap-4 sm:grid-cols-3">
            <legend className="mb-2 text-xs font-semibold tracking-wider uppercase">{l}</legend>
            {(["title", "essence", "style"] as const).map((k) => (
              <Field key={k} label={labels[k]}>
                <textarea rows={k === "title" ? 1 : 3} value={v[k][l]} placeholder={base[k][l]} onChange={(e) => setV({ ...v, [k]: { ...v[k], [l]: e.target.value } })} className={textareaClass} />
              </Field>
            ))}
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const out: Patch = {};
              for (const k of ["title", "essence", "style"] as const) {
                const x = diff(base[k], v[k]);
                if (x) out[k] = x;
              }
              save(Object.keys(out).length ? out : null);
            }}
            className={btnPrimary}
          >
            <Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}
          </button>
          {Object.keys(patch).length > 0 && <button type="button" disabled={pending} onClick={() => save(null)} className={btnGhost}>{t.resetAll}</button>}
          {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
        </div>
      </div>
    </Card>
  );
}

const EF_LABEL: Record<string, Record<Lang, string>> = {
  plus: { pl: "Światło (plus)", en: "Light (plus)", it: "Luce (più)" },
  minus: { pl: "Cień (minus)", en: "Shadow (minus)", it: "Ombra (meno)" },
  love: { pl: "Miłość", en: "Love", it: "Amore" },
  money: { pl: "Pieniądze i praca", en: "Money and work", it: "Soldi e lavoro" },
  body: { pl: "Ciało", en: "Body", it: "Corpo" },
  crystal: { pl: "Kryształ", en: "Crystal", it: "Cristallo" },
  aff: { pl: "Afirmacja", en: "Affirmation", it: "Affermazione" },
};
/** One energy 1–22: every text in three languages over the built-in one, and the chakra. */
function EnergyForm({ n, patch, d }: { n: number; patch: Patch; d: AdminDict }) {
  const base = ENERGY_DEFAULT[String(n)]!;
  const { pending, msg, save } = useSave(`energy.${n}`, d);
  const ui: Lang = d.oracle.tarot === "Tarocchi" ? "it" : d.oracle.numbers === "Liczby" ? "pl" : "en";
  const [v, setV] = useState(() => Object.fromEntries(ENERGY_FIELDS.map((f) => [f, pick(base[f], patch[f])])) as Record<(typeof ENERGY_FIELDS)[number], T>);
  const [chakra, setChakra] = useState((patch.chakra as string) || base.chakra);
  const go = () => {
    const o: Patch = {};
    for (const f of ENERGY_FIELDS) { const x = diff(base[f], v[f]); if (x) o[f] = x; }
    if (chakra !== base.chakra) o.chakra = chakra;
    save(Object.keys(o).length ? o : null);
  };
  return (
    <Card>
      <div className="grid gap-4">
        <Field label={ui === "pl" ? "Czakra" : ui === "it" ? "Chakra" : "Chakra"}>
          <select className={inputClass} value={chakra} onChange={(e) => setChakra(e.target.value)}>{Object.entries(CHAKRA_NAME).map(([k, x]) => <option key={k} value={k}>{x[ui]}</option>)}</select>
        </Field>
        {ENERGY_FIELDS.map((f) => (
          <div key={f} className="grid gap-2">
            <span className="text-xs font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{EF_LABEL[f]![ui]}</span>
            <div className="grid gap-2 md:grid-cols-3">
              {LANGS.map((l) => (
                <label key={l} className="grid gap-1">
                  <span className="text-[10px] tracking-[0.14em] text-black/40 uppercase dark:text-white/40">{l}</span>
                  {f === "crystal" || f === "aff" ? <input className={inputClass} value={v[f][l]} onChange={(e) => setV({ ...v, [f]: { ...v[f], [l]: e.target.value } })} /> : <textarea rows={3} className={textareaClass} value={v[f][l]} onChange={(e) => setV({ ...v, [f]: { ...v[f], [l]: e.target.value } })} />}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending} onClick={go} className={btnPrimary}>{d.common.save}</button>
        <button type="button" disabled={pending} onClick={() => save(null)} className={btnGhost}>{d.oracle.resetAll}</button>
        {msg && <span className="text-sm text-black/55 dark:text-white/55">{msg}</span>}
      </div>
    </Card>
  );
}
