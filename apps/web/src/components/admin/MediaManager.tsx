"use client";
import { TakePhoto } from "@/components/ui/PhotoButtons";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { saveMedia } from "@/lib/actions/admin";
import type { MediaPicks } from "@/lib/media-picks";
import { PictureChoices } from "./PictureChoices";
import { setSetting } from "@/lib/save-setting";
import { setsOf, type MediaDefaults, type MediaPick, type MediaSet } from "@/lib/media-defaults";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { ZoomButton } from "./Lightbox";
import { SlotInfo } from "./SlotInfo";
import { libraryLabels, MediaLibrary } from "./MediaLibrary";
import { useToast } from "./Toaster";
import { uploadImage } from "@/lib/files/upload";
import { SourceBadge } from "./SourceBadge";

type Slot = { group: string; key: string; label: string; original: StaticImageData | string; modern?: string; d3?: string };
const X = {
  it: { d4: "Default 4 · il tuo", d4Save: "Salva le immagini attuali come Default 4", d4H: "Fotografa le immagini che il sito mostra adesso (caricamenti compresi) e le salva come un tuo set: potrai tornarci quando vuoi, anche dopo aver cambiato tutto.", d3: "Default 3 · classico moderno", mix: "Mix", mixH: "Ogni immagine prende uno dei tre set (sempre lo stesso per quell'immagine).", custom: "Personalizzate", customH: "Acceso: le immagini che hai caricato hanno la precedenza. Spento: tutto torna al set scelto (i caricamenti restano salvati). Si accende da solo quando carichi un'immagine." },
  en: { d4: "Default 4 · yours", d4Save: "Save the current pictures as Default 4", d4H: "Takes the pictures the site shows now (uploads included) and saves them as your own set: you can go back to it whenever you like, even after changing everything.", d3: "Default 3 · modern classic", mix: "Mix", mixH: "Each picture takes one of the three sets (always the same one for that picture).", custom: "Custom", customH: "On: the pictures you uploaded win. Off: everything goes back to the chosen set (uploads stay saved). It turns on by itself when you upload a picture." },
  pl: { d4: "Domyślny 4 · twój", d4Save: "Zapisz obecne zdjęcia jako Domyślny 4", d4H: "Zapisuje zdjęcia, które strona pokazuje teraz (z wgranymi), jako twój własny zestaw: możesz do niego wrócić kiedy chcesz, nawet po zmianie wszystkiego.", d3: "Domyślny 3 · nowoczesny klasyk", mix: "Mix", mixH: "Każde zdjęcie bierze jeden z trzech zestawów (zawsze ten sam dla tego zdjęcia).", custom: "Własne", customH: "Włączone: wgrane zdjęcia mają pierwszeństwo. Wyłączone: wszystko wraca do wybranego zestawu (wgrane zostają zapisane). Włącza się samo, gdy wgrasz zdjęcie." },
} as const;

/** One sentence for each group: where its pictures are seen (N100). */
const WHAT: Partial<Record<string, { pl: string; en: string; it: string }>> = {
  arcana: { pl: "Stylizacje arkanów Matrycy: ogólna, dziesięć okazji, tkaniny, makijaż, włosy i dziesięć rzeczy. Format 4:5; rzeczy do szafy 7:10.", en: "The looks of the arcana of the Matrix: general, ten occasions, fabrics, make-up, hair and ten pieces. Format 4:5; the ten pieces 7:10.", it: "I look degli arcani della Matrice: generale, dieci occasioni, tessuti, trucco, capelli e dieci capi. Formato 4:5; i dieci capi 7:10." },
  tiles: { pl: "Zdjęcia narzędzi: na kafelkach w «Odkryj» i na stronach zbiorczych, za tytułem narzędzia w HOV APP i w łuku przy tytule stron konta. Format pionowy 4:5, najważniejsze w środku.", en: "The pictures of the tools: on the tiles of «Explore» and of the collecting pages, behind the title in the HOV APP and in the arch beside the title of the account pages. Upright, 4:5, with the subject in the middle.", it: "Le foto degli strumenti: sui riquadri di «Esplora» e delle pagine raccolta, dietro il titolo nell'HOV APP e nell'arco accanto al titolo delle pagine dell'account. In verticale, 4:5, con il soggetto al centro." },
  pages: { pl: "Duże zdjęcie na górze każdej strony. Format poziomy, najlepiej 16:9: po lewej stoi tytuł, więc tam zostaw spokojne miejsce.", en: "The large picture at the top of each page. Wide, best 16:9: the title stands on the left, so keep that side quiet.", it: "La foto grande in cima a ogni pagina. In orizzontale, meglio 16:9: a sinistra c'è il titolo, quindi lascia quel lato tranquillo." },
  openings: { pl: "Zdjęcie, którym otwiera się strona narzędzia (obok tytułu na komputerze, nad nim na telefonie).", en: "The picture that opens the page of a tool (beside the title on a computer, above it on a phone).", it: "La foto con cui si apre la pagina di uno strumento (accanto al titolo sul computer, sopra sul telefono)." },
  desks: { pl: "Okładki paneli zespołu i stołu na żywo. Pod każdą są gotowe zdjęcia do wyboru; żadne nie znika.", en: "The covers of the team panels and of the live table. Under each there are ready pictures to choose from; none is ever lost.", it: "Le copertine dei pannelli del team e del tavolo dal vivo. Sotto ognuna ci sono foto pronte tra cui scegliere; nessuna va persa." },
  empty: { pl: "Małe zdjęcia tam, gdzie lista jest jeszcze pusta.", en: "Small pictures where a list is still empty.", it: "Piccole foto dove un elenco è ancora vuoto." },
};
/** Every editorial image, grouped; each can be replaced by an upload or returned to the original. */
export function MediaManager({ slots, overrides, signNames, d, defaults, plain, picks }: { /** Chosen ready pictures and the ones used before (N99). */ picks?: MediaPicks; /** Only the pictures, without the choice of the set for the whole site. */ plain?: boolean; slots: Slot[]; overrides: Record<string, string>; signNames: Record<string, string>; d: AdminDict; defaults: MediaDefaults }) {
  const t = d.media;
  const router = useRouter();
  const toast = useToast();
  const [def, setDef] = useState(defaults);
  const [saving, startSave] = useTransition();
  const saveDef = (next: MediaDefaults) => {
    setDef(next);
    startSave(async () => {
      const r = await setSetting("media_defaults", next);
      toast(r.ok ? t.defSaved : `${d.common.error} (${r.error})`, r.ok ? undefined : "error");
      router.refresh();
    });
  };
  const loc = useLocale(), locale: "pl" | "en" | "it" = loc === "pl" || loc === "it" ? loc : "en", x = X[locale] ?? X.en;
  const groups = [...new Set(slots.map((s) => s.group))];
  const asked = useSearchParams().get("g") ?? "", [g, setG] = useState(groups.includes(asked) ? asked : groups[0]!);
  return (
    <div className="space-y-4">
      {!plain && <section className="rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm font-semibold">{t.defTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-black/55 dark:text-white/55">{t.defLead}</p>
          </div>
          <SetSwitch value={def.pick} disabled={saving} labels={[t.def1, t.def2, x.d3, x.mix, x.d4]} has4={!!def.d4} onChange={(v) => v && saveDef({ ...def, pick: v })} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" disabled={saving} onClick={() => saveDef({ ...def, d4: Object.fromEntries(slots.map((sl) => { const st = def.slots[sl.key] ?? def.pick; return [sl.key, (def.custom && overrides[sl.key]) || (st === "d1" && sl.modern) || (st === "d3" && sl.d3) || (typeof sl.original === "string" ? sl.original : "")]; }).filter(([, u]) => /^https:\/\//.test(u as string))) as Record<string, string>, d4At: new Date().toISOString() })} className="rounded-full border border-[#C6A15B] px-4 py-2 text-xs whitespace-nowrap">{x.d4Save}</button>
          <span className="min-w-0 flex-1 basis-56 text-xs text-black/55 dark:text-white/55">{x.d4H}{def.d4At ? ` · ${new Date(def.d4At).toLocaleString()}` : ""}</span>
        </div>
        {def.pick === "mix" && <p className="mt-2 text-xs text-black/55 dark:text-white/55">{x.mixH}</p>}
        <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-black/[0.06] pt-3 dark:border-white/10">
          <input type="checkbox" checked={def.custom} disabled={saving} onChange={(e) => saveDef({ ...def, custom: e.target.checked })} className="mt-1 h-4 w-4 accent-[#C6A15B]" />
          <span><span className="block text-sm font-medium">{x.custom}</span><span className="block text-xs text-black/55 dark:text-white/55">{x.customH}</span></span>
        </label>
      </section>}
      <div className="hov-tabs -mx-1 flex gap-1 overflow-x-auto hov-noscrollbar px-1">
        {groups.map((x) => {
          const n = slots.filter((s) => s.group === x && overrides[s.key]).length;
          return (
            <button key={x} type="button" onClick={() => setG(x)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm transition", g === x ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
              {t.groups[x as keyof typeof t.groups] ?? x} {n > 0 && <span className="ml-1 font-mono text-[10px] opacity-70">{n}</span>}
            </button>
          );
        })}
      </div>
      {WHAT[g] && <p className="max-w-[68ch] text-[15px] leading-relaxed text-black/65 dark:text-white/65">{WHAT[g]![locale]}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {slots.filter((s) => s.group === g).map((s) => (
          <Tile key={s.key} slot={s} url={def.custom ? overrides[s.key] : undefined} chosen={picks?.pick[s.key]} old={picks?.old[s.key]} label={signNames[s.label] ?? s.label.replace(/^[a-z]+(?= \d$)/, (k) => signNames[k] ?? k)} d={d} pin={def.slots[s.key]} site={def.pick} saving={saving} onPin={(v) => { const slots2 = { ...def.slots }; if (v) slots2[s.key] = v; else delete slots2[s.key]; saveDef({ ...def, slots: slots2 }); }} />
        ))}
      </div>
    </div>
  );
}

function Tile({ slot, url: own, chosen, old, label, d, pin, site, saving, onPin }: { chosen?: string; old?: string[]; slot: Slot; url?: string; label: string; d: AdminDict; pin?: MediaSet; site: MediaPick; saving: boolean; onPin: (v: MediaSet | null) => void }) {
  const t = d.media, url = chosen ?? own;
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const [lib, setLib] = useState(false);
  const [info, setInfo] = useState(false);
  const libText = libraryLabels(useLocale()).open;
  const set = pin ?? (site === "mix" ? null : site);
  const [bad, setBad] = useState("");
  const want = url || (set === "d1" && slot.modern ? slot.modern : set === "d3" && slot.d3 ? slot.d3 : slot.original);
  // A set picture not imported yet (or a broken link) shows the original instead of an empty frame.
  const src = bad && bad === String(want) ? slot.original : want;
  const avail = setsOf(slot.key);
  const toast = useToast();
  const done = (r: { ok: boolean; error?: string }) => {
    if (r.ok) toast(`${label} · ${d.common.saved}`);
    else {
      setErr(r.error ?? "");
      toast(`${label}: ${d.common.error} (${r.error})`, "error");
    }
    router.refresh();
  };
  const upload = (f0?: File) => {
    if (!f0) return;
    start(async () => {
      setErr("");
      const f = f0;
      const sb = supabaseBrowser();
      const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `site/${slot.key.replace(/\./g, "-")}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const up = await uploadImage(path, f);
      if (!up.ok) {
        setErr(up.error);
        toast(up.error, "error");
        return;
      }
      done(await saveMedia(slot.key, up.url));
    });
  };
  return (
    <figure className="overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
      <div className={cn("relative isolate aspect-[3/4] overflow-hidden bg-[#0C0B0D] [contain:paint]", (slot.key === "hero" || slot.group === "pages" || slot.group === "desks") && "aspect-[4/3]", (slot.group === "planets" || slot.group === "emblems") && "aspect-square")}>
        <Image src={src} alt="" fill sizes="240px" aria-hidden className="scale-110 transform-gpu object-cover opacity-40 blur-xl will-change-transform" />
        <SourceBadge src={src} />
        <Image src={src} alt="" fill sizes="240px" onError={() => { if (src !== slot.original) setBad(String(want)); }} className={cn("object-contain transition", pending && "opacity-40")} placeholder={typeof src === "string" ? "empty" : "blur"} />
        <ZoomButton images={[typeof src === "string" ? src : src.src]} className="absolute top-2 right-2" />
        <button type="button" onClick={() => setInfo(true)} aria-label="Info" title="Info" className="absolute top-2 right-11 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 font-serif text-sm text-white italic backdrop-blur hover:bg-[#B08D57] hover:text-black">i</button>
        {own && !chosen && <span className="absolute top-2 left-2 rounded bg-[#B08D57] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-black uppercase">{t.custom}</span>}
        {pending && <span className="absolute inset-0 m-auto h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />}
      </div>
      <figcaption className="space-y-2 p-3">
        <p className="truncate text-sm font-medium first-letter:uppercase">{label}</p>
        <div className="flex gap-1.5">
          <button type="button" disabled={pending} onClick={() => file.current?.click()} className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#17151A] text-xs text-white disabled:opacity-50 dark:bg-[#C6A15B] dark:text-black">
            <Icon name="upload" className="h-3.5 w-3.5" /> {t.replace}
          </button>
          <TakePhoto icon disabled={pending} cls="flex h-8 w-9 items-center justify-center rounded-md border border-black/10 dark:border-white/15" onFiles={(f) => upload(f[0])} />
          <button type="button" disabled={pending} onClick={() => setLib(true)} title={libText} aria-label={libText} className="flex h-8 w-9 items-center justify-center rounded-md border border-black/10 dark:border-white/15">
            <Icon name="dashboard" className="h-3.5 w-3.5" />
          </button>
          {own && !chosen && (
            <button type="button" disabled={pending} onClick={() => start(async () => done(await saveMedia(slot.key, null)))} className="h-8 rounded-md border border-black/10 px-2 text-xs dark:border-white/15">
              {t.reset}
            </button>
          )}
        </div>
        <PictureChoices slot={slot.key} first={typeof slot.original === "string" ? slot.original : slot.original.src} now={typeof src === "string" ? src : src.src} old={old} />
        {avail.length > 1 && (
          <div className="flex rounded-md border border-black/10 p-0.5 text-[10px] dark:border-white/15">
            {([[null, t.defSite], ["d1", "1"], ["d2", "2"], ["d3", "3"]] as const).filter(([v]) => !v || avail.includes(v)).map(([v, l]) => (
              <button key={String(v)} type="button" disabled={saving} onClick={() => onPin(v)} title={v === "d1" ? t.def1 : v === "d2" ? t.def2 : v === "d3" ? "3" : t.defSite} className={cn("h-6 min-w-0 flex-1 truncate rounded px-1.5 transition", (pin ?? null) === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 dark:text-white/55")}>
                {l}
              </button>
            ))}
          </div>
        )}
        {err && <p className="text-[11px] text-red-700">{err}</p>}
      </figcaption>
      <SlotInfo open={info} onClose={() => setInfo(false)} src={typeof src === "string" ? src : src.src} title={label} used={`${t.groups[slot.group as keyof typeof t.groups] ?? slot.group} › ${label} · ${slot.key}${url ? ` · ${t.custom}` : set ? ` · set ${set.slice(1)}` : ""}`} onUse={(u) => start(async () => done(await saveMedia(slot.key, u)))} />
      <MediaLibrary open={lib} onClose={() => setLib(false)} onPick={(u) => u[0] && start(async () => done(await saveMedia(slot.key, u[0]!)))} />
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
    </figure>
  );
}

function SetSwitch({ value, labels, disabled, onChange, has4 }: { value: MediaPick; labels: string[]; disabled?: boolean; onChange: (v: MediaPick) => void; has4?: boolean }) {
  return (
    <div className="grid w-full min-w-0 max-w-full grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 text-xs sm:flex sm:w-auto sm:flex-wrap dark:border-white/15">
      {(["d1", "d2", "d3", "mix", "d4"] as const).filter((v) => v !== "d4" || has4).map((v, i) => (
        <button key={v} type="button" disabled={disabled} onClick={() => onChange(v)} className={cn("min-h-8 min-w-0 rounded-full px-3 py-1.5 text-center leading-tight transition sm:whitespace-nowrap", value === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 dark:text-white/60")}>
          {labels[i]}
        </button>
      ))}
    </div>
  );
}
