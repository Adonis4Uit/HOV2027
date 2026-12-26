"use client";
// E8: the check of a deck. The browser looks at the 78 pictures one by one and says which are missing, small, blurred, of another shape or of another light than their sisters; each can be replaced here.
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { replaceCard } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { cardName, faceChanged, faceOf } from "@/lib/deck-face";
import type { Deck } from "@/lib/decks";
import { uploadImage } from "@/lib/files/upload";
import type { Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type T = Record<Lang, string>;
const l = (pl: string, en: string, it: string): T => ({ pl, en, it });
const X = {
  title: l("Kontrola talii", "Check of the deck", "Controllo del mazzo"), lead: l("Przeglądarka ogląda 78 obrazów i porównuje je ze sobą: brakujące, małe, nieostre, o innym kształcie, świetle lub kolorze.", "The browser looks at the 78 pictures and compares them with each other: missing, small, blurred, of another shape, light or colour.", "Il browser guarda le 78 immagini e le confronta fra loro: mancanti, piccole, sfocate, di forma, luce o colore diversi."), go: l("Sprawdź talię", "Check the deck", "Controlla il mazzo"), busy: l("Oglądam", "Looking at", "Guardo"),
  ok: l("Wszystkie karty pasują do siebie.", "All the cards go together.", "Tutte le carte stanno bene insieme."), found: l("Karty do obejrzenia", "Cards to look at", "Carte da guardare"), missing: l("brak obrazu", "no picture", "immagine mancante"), small: l("mała", "small", "piccola"), blur: l("nieostra", "blurred", "sfocata"), shape: l("inny kształt", "another shape", "forma diversa"), dark: l("ciemniejsza", "darker", "più scura"), bright: l("jaśniejsza", "brighter", "più chiara"), dull: l("mniej koloru", "less colour", "meno colore"), vivid: l("więcej koloru", "more colour", "più colore"), change: l("Zamień", "Replace", "Sostituisci"), orig: l("Przywróć pierwotną", "Back to the first one", "Rimetti la prima"), all: l("Pokaż wszystkie 78", "Show all 78", "Mostra tutte le 78"), less: l("Tylko do obejrzenia", "Only the ones to look at", "Solo quelle da guardare"), none: l("Ta talia ma tylko 22 Arkana Wielkie.", "This deck has only the 22 Major Arcana.", "Questo mazzo ha solo i 22 Arcani Maggiori."), saved: l("Karta zamieniona", "Card replaced", "Carta sostituita"), up: l("Wgrywam…", "Uploading…", "Carico…"),
};
type Look = { n: number; src: string | null; w: number; h: number; light: number; colour: number; edge: number };
type Flag = "missing" | "small" | "blur" | "shape" | "dark" | "bright" | "dull" | "vivid";
const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0; };

/** Light, colour and sharpness of a picture, on the same small canvas for every card. */
async function see(n: number, src: string | null): Promise<Look> {
  const no = { n, src, w: 0, h: 0, light: 0, colour: 0, edge: 0 }; if (!src) return no;
  const img = new window.Image(); img.crossOrigin = "anonymous"; img.src = src;
  try { await img.decode(); } catch { return no; }
  const W = 200, H = 300, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0, W, H);
  let d: Uint8ClampedArray; try { d = x.getImageData(0, 0, W, H).data; } catch { return { ...no, w: img.naturalWidth, h: img.naturalHeight, edge: -1 }; }
  const g = new Float32Array(W * H); let light = 0, colour = 0;
  for (let i = 0; i < g.length; i++) { const r = d[i * 4]!, b = d[i * 4 + 1]!, v = d[i * 4 + 2]!; g[i] = 0.3 * r + 0.59 * b + 0.11 * v; light += g[i]!; colour += Math.max(r, b, v) - Math.min(r, b, v); }
  let s = 0, q = 0, m = 0; for (let y = 1; y < H - 1; y++) for (let i = 1; i < W - 1; i++) { const k = y * W + i, e = 4 * g[k]! - g[k - 1]! - g[k + 1]! - g[k - W]! - g[k + W]!; s += e; q += e * e; m++; }
  return { n, src, w: img.naturalWidth, h: img.naturalHeight, light: light / g.length, colour: colour / g.length, edge: q / m - (s / m) ** 2 };
}
/** Compared with the middle of its own family (majors with majors): decks often draw the two halves in different ways. */
function judge(all: Look[]): Map<number, Flag[]> {
  const out = new Map<number, Flag[]>();
  for (const part of [all.filter((x) => x.n < 23), all.filter((x) => x.n > 22)]) {
    const ok = part.filter((x) => x.w), W = mid(ok.map((x) => x.w)), R = mid(ok.map((x) => x.w / x.h)), E = mid(ok.map((x) => x.edge)), I = mid(ok.map((x) => x.light)), C = mid(ok.map((x) => x.colour)), dI = Math.max(9, mid(ok.map((x) => Math.abs(x.light - I)))), dC = Math.max(8, mid(ok.map((x) => Math.abs(x.colour - C))));
    for (const x of part) { const f: Flag[] = []; if (!x.w) f.push("missing"); else { if (x.w < 500 || x.w < W * 0.65) f.push("small"); if (Math.abs(x.w / x.h - R) > R * 0.035) f.push("shape"); if (x.edge >= 0) { if (x.edge < E * 0.3) f.push("blur"); if (x.light < I - dI * 3.6) f.push("dark"); if (x.light > I + dI * 3.6) f.push("bright"); if (x.colour < C - dC * 3.6) f.push("dull"); if (x.colour > C + dC * 3.6) f.push("vivid"); } } if (f.length) out.set(x.n, f); }
  }
  return out;
}

export function DeckCheck({ deck, patches, L }: { deck: Deck; patches: Record<string, unknown>; L: Lang }) {
  const [seen, setSeen] = useState<Look[] | null>(null), [at, setAt] = useState(0), [every, setEvery] = useState(false), [up, setUp] = useState(0), [, start] = useTransition(), toast = useToast(), router = useRouter();
  const many = Array.from({ length: 78 }, (_, i) => i + 1).some((n) => n > 22 && faceOf(deck, n, patches)), list = Array.from({ length: many ? 78 : 22 }, (_, i) => i + 1);
  const run = async () => { const out: Look[] = []; setSeen(null); for (const n of list) { setAt(n); out.push(await see(n, faceOf(deck, n, patches))); } setAt(0); setSeen(out); };
  const bad = seen ? judge(seen) : null, show = seen?.filter((x) => every || bad!.has(x.n)) ?? [];
  const put = (n: number, url: string | null) => start(async () => { const r = await replaceCard(deck.slug, n, url); if (!r.ok) return toast(`✗ ${r.error}`, "error"); const next = url ?? faceOf({ ...deck, cards: Object.fromEntries(Object.entries(deck.cards ?? {}).flatMap(([k, v]) => (k === String(n) && deck.cards[`_${n}`] !== undefined ? [[k, deck.cards[`_${n}`]!]] : k === `_${n}` ? [] : [[k, v]]))) }, n, deck.slug === "venus" ? {} : patches), look = await see(n, next); setSeen((v) => v && v.map((x) => (x.n === n ? look : x))); toast(X.saved[L], "ok"); router.refresh(); });
  const take = async (n: number, f: File) => { setUp(n); const ext = f.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg", r = await uploadImage(`decks/${deck.slug}/${String(n).padStart(2, "0")}-${Date.now().toString(36)}.${ext}`, f); setUp(0); if (r.ok) put(n, r.url); else toast(`✗ ${r.error}`, "error"); };
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4"><div className="min-w-0 flex-1 basis-72"><h3 className="font-display text-[1.7rem] leading-tight">{X.title[L]}</h3><p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.lead[L]} {!many && X.none[L]}</p></div><button type="button" disabled={at > 0} onClick={() => void run()} className={btnPrimary}>{at ? `${X.busy[L]} ${at}/${list.length}…` : X.go[L]}</button></div>
      {seen && <div role="status" className="mt-5"><div className="flex flex-wrap items-center gap-3"><p className="text-[16px] font-medium">{bad!.size ? `${X.found[L]}: ${bad!.size}` : X.ok[L]}</p><button type="button" onClick={() => setEvery((v) => !v)} className={btnGhost}>{X[every ? "less" : "all"][L]}</button></div>
        <ul className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">{show.map((x) => (
          <li key={x.n} className="flex min-w-0 gap-4"><span className="relative block aspect-[2/3] w-24 shrink-0 self-start overflow-hidden rounded-lg bg-black/[0.06] dark:bg-white/10">{/* eslint-disable-next-line @next/next/no-img-element */}{x.src && x.w > 0 && <img src={x.src} alt="" className="h-full w-full object-cover" />}</span>
            <span className="min-w-0"><span className="block text-[16px] leading-tight font-medium">{cardName(x.n, L)}</span><span className={cn("mt-1 block text-[15px]", bad!.has(x.n) ? "text-[#8A5A1E] dark:text-[#E3B975]" : "text-black/60 dark:text-white/60")}>{(bad!.get(x.n) ?? []).map((f) => X[f][L]).join(", ")}{x.w > 0 && `${bad!.has(x.n) ? " · " : ""}${x.w} × ${x.h}`}</span>
              <span className="mt-2 block text-[15px]">{up === x.n ? X.up[L] : <PhotoButtons onFiles={(f) => f[0] && void take(x.n, f[0])} cls={cn(btnGhost, "px-3")} className="flex flex-wrap gap-2" />}</span>{faceChanged(deck, x.n, patches) && <button type="button" onClick={() => put(x.n, null)} className="mt-2 min-h-11 text-left text-[15px] underline underline-offset-4">{X.orig[L]}</button>}</span></li>
        ))}</ul></div>}
    </Card>
  );
}
