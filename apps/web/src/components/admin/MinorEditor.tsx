"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { saveContent } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { minorImage, minorName, minorSlug, RANKS, SUIT, SUITS, type MinorPatch, type MinorText, type Suit, type T3 } from "@/lib/minor";
import type { Lang } from "@/lib/tarot";
import { ImageUploader } from "./ImageUploader";
import { ZoomButton } from "./Lightbox";
import { btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

export type MinorBase = Record<string, Record<Lang, MinorText>>;
const LANGS: Lang[] = ["pl", "en", "it"];
const MEANING: Record<Lang, string> = { pl: "Znaczenie", en: "Meaning", it: "Significato" };
const FIELDS = ["name", "keywords", "meaning", "style", "shadow"] as const;
type FieldKey = (typeof FIELDS)[number];

/** Admin › Oracle › Minor arcana: picture, name, words and texts of the 56 cards, over the built-in ones. */
export function MinorEditor({ patches, base, d }: { patches: Record<string, unknown>; base: MinorBase; d: AdminDict }) {
  const [suit, setSuit] = useState<Suit>("cups");
  const [rank, setRank] = useState(1);
  const slug = minorSlug(suit, rank);
  const lang = (["pl", "en", "it"] as const).find((l) => d.oracle.title === { pl: "Wyrocznia", en: "Oracle", it: "Oracolo" }[l]) ?? "en";
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {SUITS.map((s) => <button key={s} type="button" onClick={() => setSuit(s)} aria-pressed={s === suit} className={cn("min-h-10 rounded-full border px-4 text-xs transition", s === suit ? "border-[#B08D57] bg-[#B08D57]/15 font-medium" : "border-black/10 dark:border-white/15")}>{SUIT[s].name[lang]}</button>)}
      </div>
      <div className="hov-noscrollbar -mx-2 flex gap-2 overflow-x-auto px-2 pt-2 pb-3" data-lenis-prevent>
        {RANKS.map((r) => {
          const p = patches[`tarot.${minorSlug(suit, r)}`] as MinorPatch | undefined;
          const img = p?.image || minorImage(suit, r, true);
          return (
            <button key={r} type="button" onClick={() => setRank(r)} aria-label={minorName(suit, r)[lang]} className={cn("relative aspect-[0.57] w-14 shrink-0 overflow-hidden rounded-md ring-2 transition", rank === r ? "ring-[#B08D57]" : "opacity-70 ring-transparent hover:opacity-100")}>
              <Image src={img} alt="" fill sizes="56px" unoptimized={img.startsWith("/files/")} className="object-cover" />
              {p && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#C6A15B]" />}
            </button>
          );
        })}
      </div>
      <MinorForm key={slug} suit={suit} rank={rank} base={base[slug]!} patch={(patches[`tarot.${slug}`] ?? {}) as MinorPatch} lang={lang} d={d} />
    </>
  );
}

function MinorForm({ suit, rank, base, patch, lang, d }: { suit: Suit; rank: number; base: Record<Lang, MinorText>; patch: MinorPatch; lang: Lang; d: AdminDict }) {
  const slug = minorSlug(suit, rank);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const name = minorName(suit, rank);
  const std = (k: FieldKey, l: Lang) => (k === "name" ? name[l] : k === "keywords" ? base[l].keywords.join(", ") : base[l][k]);
  const own = (k: FieldKey, l: Lang) => (k === "keywords" ? patch.keywords?.[l]?.join(", ") : patch[k]?.[l]);
  const [image, setImage] = useState<string[]>(patch.image ? [patch.image] : []);
  const [v, setV] = useState(() => Object.fromEntries(FIELDS.map((k) => [k, Object.fromEntries(LANGS.map((l) => [l, own(k, l) ?? std(k, l)]))])) as Record<FieldKey, T3>);
  const label: Record<FieldKey, string> = { name: d.oracle.name, keywords: d.oracle.keywords, meaning: MEANING[lang], style: d.oracle.style, shadow: d.oracle.shadow };
  const save = (value: Record<string, unknown> | null) => start(async () => {
    const r = await saveContent(`tarot.${slug}`, value);
    setMsg(r.ok ? d.common.saved : `${d.common.error} (${r.error})`);
    if (r.ok) router.refresh();
  });
  const submit = () => {
    const out: Record<string, unknown> = {};
    if (image[0]) out.image = image[0];
    for (const k of FIELDS) {
      const o: Partial<Record<Lang, string | string[]>> = {};
      for (const l of LANGS) {
        const x = v[k][l].trim();
        if (!x || x === std(k, l)) continue;
        o[l] = k === "keywords" ? x.split(",").map((y) => y.trim()).filter(Boolean).slice(0, 5) : x;
      }
      if (Object.keys(o).length) out[k] = o;
    }
    save(Object.keys(out).length ? out : null);
  };
  const back = () => { setImage([]); setV(Object.fromEntries(FIELDS.map((k) => [k, Object.fromEntries(LANGS.map((l) => [l, std(k, l)]))])) as Record<FieldKey, T3>); save(null); };
  const pic = image[0] || minorImage(suit, rank);
  return (
    <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
      <Card title={name[lang]}>
        <div className="relative mx-auto mb-4 aspect-[0.577] w-40 overflow-hidden rounded-lg bg-[#F3EEE6]">
          <Image src={pic} alt="" fill sizes="160px" unoptimized={pic.startsWith("/files/")} className="object-cover" />
          <ZoomButton images={[pic]} className="absolute top-2 right-2" />
        </div>
        <ImageUploader value={image} onChange={setImage} folder="tarot" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "2:3" }} />
        <Link href={`/tarot/${slug}`} className={cn(btnGhost, "mt-3")}><Icon name="eye" className="h-4 w-4" /> /tarot/{slug}</Link>
      </Card>
      <Card>
        <div className="space-y-6">
          {LANGS.map((l) => (
            <fieldset key={l} className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-xs font-semibold tracking-wider uppercase">{l}</legend>
              {FIELDS.map((k) => {
                const P = { value: v[k][l], placeholder: std(k, l), onChange: (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: { ...x[k], [l]: e.target.value } })) };
                return <Field key={k} label={label[k]} className={k === "meaning" ? "sm:col-span-2" : undefined}>{k === "name" || k === "keywords" ? <input {...P} className={inputClass} /> : <textarea rows={3} {...P} className={textareaClass} />}</Field>;
              })}
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pending} onClick={submit} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}</button>
            {Object.keys(patch).length > 0 && <button type="button" disabled={pending} onClick={back} className={btnGhost}>{d.oracle.resetAll}</button>}
            {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
          </div>
        </div>
      </Card>
    </div>
  );
}
