"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { readLook } from "@/lib/look";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COLOURS } from "@/lib/style";
import { gname, MANNEQUIN_PHOTO, type Garment, type Views } from "@/lib/tryon";
import { FINISHES, FOCUSES, Mannequin3D, MANNEQUIN_STYLES, POSES, type Gender, type MannequinApi, type MannequinFinish, type MannequinPose, type MannequinStyle } from "./Mannequin3D";
import { FIT_MOTIONS, type FitMotion } from "./engine";
import { PieceSheet } from "./PieceSheet";
import { VenusAdvice } from "./VenusAdvice";
import { composeLook, deliver } from "./snapshot";

const VIEWS = ["front", "side", "back"] as const;
const OUTER = new Set(["jacket", "coat"]);
const NECK = new Set(["necklace", "pearls"]);
const KEY = "hov.fitting.v2", MINE = "hov.fitting.mine", LOOKS = "hov.fitting.looks";
type SavedLook = { id: string; name: string; gender: Gender; finish: MannequinFinish; pose: MannequinPose; worn: string[]; sculpt?: MannequinStyle };
const read = <T,>(k: string, d: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? d;
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch { /* storage full or blocked */ }
};

/**
 * The fitting room: a 3D mannequin (female or male, seven finishes, four poses) you can turn, tilt, zoom and
 * open full screen; it wears the house pieces and your own (photographed and cut out in the browser). Every
 * combination is read: the Venus sign and the style it speaks to. Looks can be saved and kept as pictures.
 */
export function FittingRoom({ garments, photos = MANNEQUIN_PHOTO, config }: { garments: Garment[]; photos?: { female: string; male: string }; /** Admin › HOV APP › Fitting room. */ config?: { mannequin: MannequinStyle; ownPieces: boolean; snapshots: boolean; scans?: { female?: string; male?: string }; photoCloth?: boolean; /** "photo" (default): always opens on the bare female mannequin, photo view. "last": the last look, in 3D. */ open?: "photo" | "last"; /** The counsel of Venus, and looks composed for each sign. */ advice?: boolean; signLooks?: Partial<Record<string, string[]>> } }) {
  const cfg = config ?? { mannequin: "couture" as MannequinStyle, ownPieces: true, snapshots: true };
  const t = useTranslations("Fitting");
  const ts = useTranslations("Signs");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const locale = useLocale();
  const { user } = useAuth();
  const { chart } = useMyChart();
  const [gender, setGender] = useState<Gender>("female");
  const [finish, setFinish] = useState<MannequinFinish>("ivory");
  const [pose, setPose] = useState<MannequinPose>("neutral");
  const [sculpt, setSculpt] = useState<MannequinStyle>(cfg.mannequin);
  const [motion, setMotion] = useState<FitMotion>("idle");
  const [worn, setWorn] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const openPhoto = cfg.open !== "last";
  const [mode, setMode] = useState<"3d" | "photo">(openPhoto ? "photo" : "3d");
  const [view, setView] = useState(0);
  const [mine, setMine] = useState<Garment[]>([]);
  const [looks, setLooks] = useState<SavedLook[]>([]);
  const [full, setFull] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"all" | "clothes" | "extras" | "mine">("all");
  const mq = useRef<MannequinApi | null>(null);
  const [restored, setRestored] = useState(false);
  const all = useMemo(() => [...mine, ...garments], [mine, garments]);

  // Your own pieces and your saved looks come back on the next visit (this browser only); the last look only when
  // the admin chose «last look» as the way the room opens.
  useEffect(() => {
    const m = read<Garment[]>(MINE, []);
    setMine(m);
    setLooks(read<SavedLook[]>(LOOKS, []));
    const s = read<Partial<SavedLook> | null>(KEY, null);
    const known = (x: string) => [...m, ...garments].some((g) => g.slug === x);
    if (openPhoto) {
      // The house rule: every visit starts from the bare female mannequin, in photo view. Only the finish chosen last time is kept.
      if (s?.finish && s.finish in FINISHES) setFinish(s.finish);
    } else if (s) {
      if (s.gender === "male" || s.gender === "female") setGender(s.gender);
      if (s.finish && s.finish in FINISHES) setFinish(s.finish);
      if (s.pose && (POSES as readonly string[]).includes(s.pose)) setPose(s.pose);
      if (s.sculpt === "classic" || s.sculpt === "couture" || (s.sculpt === "scan" && cfg.scans)) setSculpt(s.sculpt);
      if (Array.isArray(s.worn)) setWorn(s.worn.filter(known));
    } else {
      const first = garments.find((g) => g.gender !== "male" && g.category === "dress") ?? garments.find((g) => g.gender !== "male");
      if (first) {
        setWorn([first.slug]);
        setFocus(first.slug);
      }
    }
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Only once the saved look is back on screen: writing earlier would save the defaults over it.
  useEffect(() => {
    if (restored) write(KEY, { gender, finish, pose, worn, sculpt });
  }, [restored, gender, finish, pose, worn, sculpt]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(""), 2600);
    return () => clearTimeout(id);
  }, [note]);
  // Full screen: the page behind does not scroll; Esc leaves it.
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [full]);

  const fits = useCallback((g: Garment) => g.gender === gender || g.gender === "unisex", [gender]);
  const list = useMemo(
    () => all.filter(fits).filter((g) => {
      const extra = g.category === "hat" || g.category === "shoes" || g.category === "jewelry";
      return filter === "all" ? true : filter === "mine" ? g.id.startsWith("mine-") : filter === "extras" ? extra : !extra;
    }),
    [all, fits, filter],
  );
  const wear = useMemo(() => worn.map((s) => all.find((g) => g.slug === s)).filter((g): g is Garment => !!g && fits(g)), [worn, all, fits]);
  const focused = wear.find((g) => g.slug === focus) ?? [...wear].reverse().find((g) => g.renders?.[gender]?.front) ?? wear[wear.length - 1] ?? null;
  const shots: Views | undefined = focused?.renders?.[gender];
  const frames = VIEWS.map((k) => [k, shots?.[k]] as const).filter((x): x is readonly ["front" | "side" | "back", string] => !!x[1]);
  // Photo: a studio still of the whole look (every piece, accessories too), taken from the same figure, so it is
  // always there. Where a piece has its own editorial pictures, those can be seen as well.
  const hasEditorial = frames.length > 0;
  const [photoKind, setPhotoKind] = useState<"studio" | "editorial">("studio");
  const [stills, setStills] = useState<Record<"front" | "side" | "back", string> | null>(null);
  const editorial = photoKind === "editorial" && hasEditorial;
  useEffect(() => {
    if (photoKind === "editorial" && !hasEditorial) setPhotoKind("studio");
    setView(0);
  }, [hasEditorial, photoKind, focused?.slug, mode]);
  useEffect(() => {
    if (mode !== "photo" || editorial) return;
    setStills(null);
    // Nothing worn: the photograph of the bare mannequin is shown as it is (no still taken from the 3D figure).
    if (wear.length === 0) return;
    const id = window.setTimeout(() => { try { setStills(mq.current?.studio() ?? null); } catch { setStills(null); } }, 650);
    return () => window.clearTimeout(id);
  }, [mode, editorial, wear, gender, finish, pose, sculpt]);
  // Looking closely at a photo: zoom with two fingers, the wheel, a double tap or the buttons; drag to move when zoomed.
  const [pz, setPz] = useState({ z: 1, x: 0, y: 0 });
  const touch = useRef<{ pts: Map<number, [number, number]>; d0: number; z0: number }>({ pts: new Map(), d0: 0, z0: 1 });
  const zoomTo = (z: number) => setPz((p) => { const n = Math.min(5, Math.max(1, z)); return n === 1 ? { z: 1, x: 0, y: 0 } : { z: n, x: p.x * (n / p.z), y: p.y * (n / p.z) }; });
  useEffect(() => setPz({ z: 1, x: 0, y: 0 }), [mode, view, photoKind]);
  const pics: (readonly ["front" | "side" | "back", string])[] = editorial ? frames : stills ? VIEWS.map((k) => [k, stills[k]] as const).filter((x) => !!x[1]) : [];
  const canPhoto = true;
  const look = useMemo(() => readLook(wear), [wear]);
  const top = look.signs[0] as Sign | undefined;
  const myVenus = (chart?.venus.sign ?? null) as Sign | null;
  const styleNames = [...new Set(look.styles.map((s) => s[locale] || s.en || "").filter(Boolean))];

  const toggle = (g: Garment) => {
    setFocus(g.slug);
    setWorn((cur) => {
      if (cur.includes(g.slug)) return cur.filter((x) => x !== g.slug);
      const clash = (s: string) => {
        const o = all.find((x) => x.slug === s);
        if (!o) return true;
        const c = o.category;
        if (g.category === "hat" || g.category === "shoes") return c === g.category;
        if (g.category === "jewelry") return c === "jewelry" && (o.shape === g.shape || (NECK.has(o.shape ?? "") && NECK.has(g.shape ?? "")));
        if (c === "hat" || c === "shoes" || c === "jewelry") return false;
        if (g.category === "dress") return c === "dress" || c === "trousers" || c === "skirt" || c === "top";
        if (g.category === "trousers" || g.category === "skirt") return c === "dress" || c === "trousers" || c === "skirt";
        if (g.category === "top") return c === "dress" || c === "top";
        return OUTER.has(c);
      };
      return [...cur.filter((s) => !clash(s)), g.slug];
    });
  };
  const addMine = (g: Garment) => {
    const next = [g, ...mine].slice(0, 12);
    setMine(next);
    write(MINE, next);
    setFilter("all");
    setMode("3d");
    toggle(g);
  };
  const dropMine = (g: Garment) => {
    const next = mine.filter((x) => x.slug !== g.slug);
    setMine(next);
    write(MINE, next);
    setWorn((w) => w.filter((x) => x !== g.slug));
  };
  const saveLook = () => {
    if (!wear.length) return;
    const l: SavedLook = { id: `${Date.now()}`, name: top ? t("lookOf", { sign: ts(top) }) : t("look"), gender, finish, pose, worn };
    const next = [l, ...looks].slice(0, 20);
    setLooks(next);
    write(LOOKS, next);
    setNote(t("saved"));
    // Signed-in members also keep it with their app account (pieces of the house only).
    if (user) void supabaseBrowser().from("app_saves").insert({ user_id: user.id, kind: "tryon", title: l.name, data: { gender, finish, pose, worn: worn.filter((s) => !s.startsWith("mine-")), signs: look.signs.slice(0, 3) } }).then(() => undefined, () => undefined);
  };
  const loadLook = (l: SavedLook) => {
    setGender(l.gender);
    setFinish(l.finish);
    setPose(l.pose);
    setWorn(l.worn.filter((s) => all.some((g) => g.slug === s)));
    setMode("3d");
  };
  const shoot = async () => {
    if (!mq.current) return;
    setMode("3d");
    const probe = document.querySelector(".font-display");
    const blob = await composeLook(
      mq.current.snapshot(),
      { title: top ? t("speaks", { sign: tin(top) }) : t("title1"), line: top ? tst(`${top}.archetype`) : "", pieces: wear.slice(0, 4).map((g) => gname(g, locale)) },
      { display: probe ? getComputedStyle(probe).fontFamily : "Georgia, serif", sans: getComputedStyle(document.body).fontFamily },
    );
    if (blob) {
      await deliver(blob, `house-of-venus-look-${Date.now()}`, t("metaTitle"));
      setNote(t("shot"));
    }
  };

  const drag = useRef<number | null>(null);
  const turn = (d: number) => setView((x) => (x + d + Math.max(1, pics.length)) % Math.max(1, pics.length));
  const chip = "rounded-full border px-4 py-2 text-[11px] tracking-[0.16em] uppercase transition-colors";
  const round = "flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/45 backdrop-blur transition-colors hover:border-[#C9A46A]";
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
      {/* —— the stage —— */}
      <div className="lg:sticky lg:top-[calc(var(--hov-header-h,0px)+1.5rem)]">
        <div className={cn("overflow-hidden bg-[radial-gradient(90%_70%_at_50%_30%,#3A1630,#170C18_70%)] text-[#EDE6DA]", full ? "fixed inset-0 z-[95] animate-[hov-fade-in_.3s_both]" : "relative aspect-[3/4] max-h-[80svh] w-full rounded-[2rem] shadow-[0_40px_100px_-50px_rgba(0,0,0,.8)]")}>
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(60%_100%_at_50%_100%,rgba(201,164,106,.18),transparent)]" />
          <Mannequin3D
            gender={gender}
            finish={finish}
            pose={pose}
            wear={wear}
            sculpt={sculpt}
            motion={motion}
            scans={cfg.scans}
            photoCloth={cfg.photoCloth !== false}
            immersive={full}
            onApi={(a) => (mq.current = a)}
            className={cn("absolute inset-0 transition-opacity duration-500", full && "bottom-24", mode === "photo" && "pointer-events-none opacity-0")}
            labels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut"), loading: t("loading"), hint: t(full ? "hintFull" : "hint3d"), reset: t("reset"), auto: t("auto"), front: t("views.front"), side: t("views.side"), back: t("views.back") }}
          />
          {mode === "photo" && canPhoto && (
            <div
              className={cn("absolute inset-0 animate-[hov-fade-in_.5s_both] cursor-ew-resize touch-pan-y", editorial ? "bg-[#EFE9DF]" : "bg-[radial-gradient(120%_85%_at_50%_28%,#F7F2E9_0%,#EAE2D3_55%,#D9CFBD_100%)]")}
              style={{ touchAction: pz.z > 1 ? "none" : "pan-y" }}
              onWheel={(e) => zoomTo(pz.z * (e.deltaY < 0 ? 1.18 : 0.85))}
              onDoubleClick={() => zoomTo(pz.z > 1 ? 1 : 2.6)}
              onPointerDown={(e) => {
                const t = touch.current;
                t.pts.set(e.pointerId, [e.clientX, e.clientY]);
                if (t.pts.size === 2) { const [a, b] = [...t.pts.values()]; t.d0 = Math.hypot(a![0] - b![0], a![1] - b![1]) || 1; t.z0 = pz.z; drag.current = null; }
                else drag.current = e.clientX;
              }}
              onPointerMove={(e) => {
                const t = touch.current, prev = t.pts.get(e.pointerId);
                if (!prev) return;
                t.pts.set(e.pointerId, [e.clientX, e.clientY]);
                if (t.pts.size === 2) { const [a, b] = [...t.pts.values()]; zoomTo(t.z0 * (Math.hypot(a![0] - b![0], a![1] - b![1]) / t.d0)); }
                else if (pz.z > 1) setPz((p) => ({ ...p, x: p.x + e.clientX - prev[0], y: p.y + e.clientY - prev[1] }));
              }}
              onPointerCancel={(e) => { touch.current.pts.delete(e.pointerId); drag.current = null; }}
              onPointerUp={(e) => {
                touch.current.pts.delete(e.pointerId);
                if (drag.current === null || pz.z > 1) { drag.current = null; return; }
                const dx = e.clientX - drag.current;
                drag.current = null;
                if (Math.abs(dx) > 30) turn(dx < 0 ? 1 : -1);
              }}
            >
              <div className="absolute inset-0 will-change-transform" style={{ transform: `translate(${pz.x}px, ${pz.y}px) scale(${pz.z})`, transition: touch.current.pts.size ? "none" : "transform .25s ease" }}>
              {editorial
                ? frames.map(([k, src], i) => (
                  <Image key={k} src={src} alt={focused ? gname(focused, locale) : ""} fill sizes="(min-width: 1024px) 50vw, 100vw" priority={i === 0} className={cn("object-contain transition-opacity duration-500", i === view ? "opacity-100" : "opacity-0")} draggable={false} />
                ))
                : pics.map(([k, src], i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={src} alt={t("studioPhoto")} className={cn("absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_30px_rgba(60,40,30,.22)] transition-opacity duration-500", i === view ? "opacity-100" : "opacity-0")} draggable={false} />
                ))}
              </div>
              <div className="absolute right-3 bottom-16 flex flex-col gap-2">
                {([["+", t("zoomIn"), () => zoomTo(pz.z * 1.4)], ["−", t("zoomOut"), () => zoomTo(pz.z / 1.4)], ["⟲", t("reset"), () => zoomTo(1)]] as const).map(([g, l, fn]) => (
                  <button key={g} type="button" aria-label={l} title={l} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onClick={fn} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-lg text-white backdrop-blur disabled:opacity-40" disabled={g !== "+" && pz.z === 1}>{g}</button>
                ))}
              </div>
              {pz.z > 1 && <span className="absolute top-16 right-3 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] text-white backdrop-blur">{Math.round(pz.z * 100)}%</span>}
              {!editorial && !stills && (wear.length === 0
                ? <Image src={photos[gender]} alt={t("studioPhoto")} fill sizes="(min-width: 1024px) 50vw, 100vw" priority className="object-contain" />
                : <span className="absolute inset-0 flex items-center justify-center text-[11px] tracking-[0.19em] text-[#141113]/60 uppercase">{t("studioWait")}</span>)}
              {hasEditorial && (
                <div className="absolute top-16 left-3 inline-flex rounded-full bg-black/45 p-1 text-[11px] tracking-[0.09em] uppercase backdrop-blur" role="group">
                  {(["studio", "editorial"] as const).map((k) => (
                    <button key={k} type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => { setPhotoKind(k); setView(0); }} aria-pressed={photoKind === k} className={cn("rounded-full px-3 py-1.5 transition-colors", photoKind === k ? "bg-[#EDE6DA] text-[#141113]" : "text-white/85")}>{t(`photoKinds.${k}`)}</button>
                  ))}
                </div>
              )}
              {pics.length > 1 && (
                <>
                  <button type="button" onClick={() => turn(-1)} aria-label={t("prevView")} className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur">←</button>
                  <button type="button" onClick={() => turn(1)} aria-label={t("nextView")} className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur">→</button>
                  <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
                    {pics.map(([k], i) => (
                      <button key={k} type="button" onClick={() => setView(i)} className={cn("rounded-full px-3 py-1.5 text-[11px] tracking-[0.10em] uppercase backdrop-blur transition-colors", i === view ? "bg-[#141113] text-[#EDE6DA]" : "bg-black/15 text-[#141113]")}>{t(`views.${k}`)}</button>
                    ))}
                  </div>
                </>
              )}
              <span className="absolute bottom-14 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-[11px] tracking-[0.10em] whitespace-nowrap text-white uppercase backdrop-blur">{t(editorial ? "aiPhoto" : "studioPhoto")}</span>
            </div>
          )}
          {/* top bar: 3D / photo, picture, save, full screen */}
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="inline-flex rounded-full bg-black/45 p-1 text-[11px] tracking-[0.14em] uppercase backdrop-blur" role="group">
              <button type="button" onClick={() => setMode("3d")} aria-pressed={mode === "3d"} className={cn("rounded-full px-3.5 py-2 transition-colors", mode === "3d" ? "bg-[#EDE6DA] text-[#141113]" : "text-white/80")}>3D</button>
              <button type="button" onClick={() => canPhoto && setMode("photo")} disabled={!canPhoto} aria-pressed={mode === "photo"} title={canPhoto ? undefined : t("noPhoto")} className={cn("rounded-full px-3.5 py-2 transition-colors disabled:opacity-35", mode === "photo" ? "bg-[#EDE6DA] text-[#141113]" : "text-white/80")}>{t("photo")}</button>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={shoot} aria-label={t("shoot")} title={t("shoot")} className={cn(round, !cfg.snapshots && "hidden")}>
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
              </button>
              <button type="button" onClick={saveLook} disabled={!wear.length} aria-label={t("save")} title={t("save")} className={cn(round, "disabled:opacity-40")}><Icon name="heart" className="h-[18px] w-[18px]" /></button>
              <button type="button" onClick={() => setFull((v) => !v)} aria-label={t(full ? "exitFull" : "full")} title={t(full ? "exitFull" : "full")} className={round}>
                {full ? <Icon name="close" className="h-4 w-4" /> : <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>}
              </button>
            </div>
          </div>
          {note && <p className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 animate-[hov-pop_.4s_ease-out] rounded-full bg-[#EDE6DA] px-4 py-2 text-[11px] tracking-[0.16em] whitespace-nowrap text-[#141113] uppercase">{note}</p>}
          {/* Full screen: a strip to keep trying pieces without leaving. */}
          {full && (
            <ul className="hov-noscrollbar absolute inset-x-0 bottom-0 flex h-24 items-center gap-2 overflow-x-auto bg-black/40 px-3 backdrop-blur" data-no-hint>
              {all.filter(fits).map((g) => (
                <li key={g.slug} className="shrink-0">
                  <button type="button" onClick={() => toggle(g)} aria-pressed={worn.includes(g.slug)} title={gname(g, locale)} className={cn("relative block h-[72px] w-[58px] overflow-hidden rounded-xl border-2 transition-colors", worn.includes(g.slug) ? "border-[#C9A46A]" : "border-transparent")}>
                    {g.packshot ? <Image src={g.packshot} alt={gname(g, locale)} fill sizes="58px" unoptimized={g.packshot.startsWith("data:")} className="object-cover" /> : <span className="absolute inset-0" style={{ background: g.color }} />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {wear.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {wear.map((g) => (
              <li key={g.slug} className={cn("inline-flex items-center rounded-full border text-xs transition-colors", focused?.slug === g.slug ? "border-gold bg-gold/10" : "border-hairline")}>
                <button type="button" onClick={() => setFocus(g.slug)} className="inline-flex items-center gap-2 py-1 pl-1">
                  <span className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: g.color }} />
                  {gname(g, locale)}
                </button>
                <button type="button" aria-label={t("remove")} onClick={() => toggle(g)} className="px-2.5 py-1 text-muted hover:text-ink">×</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* —— the controls —— */}
      <div className="min-w-0 space-y-9">
        {/* What the combination says */}
        {top && (
          <section key={`${top}-${wear.length}`} className="relative animate-[hov-fade-in_.6s_both] overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-plum/10 p-6">
            <span aria-hidden className="absolute -top-8 -right-4 text-gold/15"><Icon name={ZODIAC_ICONS[top]} className="h-32 w-32" /></span>
            <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("readKicker")}</p>
            <p className="mt-2 font-display text-[clamp(1.6rem,3.4vw,2.2rem)] leading-tight">{t("speaks", { sign: tin(top) })}</p>
            <p className="mt-1 font-display text-lg text-muted italic">{tst(`${top}.archetype`)}{styleNames.length ? ` · ${styleNames.slice(0, 2).join(" · ")}` : ""}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">“{tst(`${top}.essence`)}”</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {look.signs.slice(0, 3).map((s, i) => (
                <Link key={s} href={`/venus/${s}`} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] tracking-[0.13em] uppercase", i === 0 ? "border-gold bg-gold/15" : "border-hairline text-muted")}>
                  <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5 text-gold" /> {ts(s)}
                </Link>
              ))}
              <span className="ml-1 flex gap-1">{look.colors.slice(0, 5).map((c) => <span key={c} className="h-5 w-5 rounded-full ring-1 ring-black/15" style={{ background: c }} />)}</span>
            </div>
            {myVenus && (
              <p className="mt-4 border-t border-hairline pt-4 text-sm leading-relaxed">
                {look.signs.slice(0, 3).includes(myVenus) ? (
                  <><span className="text-gold">✦</span> {t("yours", { sign: tin(myVenus) })}</>
                ) : (
                  <>{t("notYours", { sign: tin(myVenus) })} <span className="text-muted">{tst(`${myVenus}.signature`)}</span> <span className="ml-1 inline-flex gap-1 align-middle">{COLOURS[myVenus].map((c) => <span key={c} className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-black/15" style={{ background: c }} />)}</span></>
                )}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={shoot} className={cn(chip, "border-ink bg-ink text-bg", !cfg.snapshots && "hidden")}>{t("shoot")}</button>
              <button type="button" onClick={saveLook} className={cn(chip, "border-hairline hover:border-gold")}>{t("save")}</button>
              <Link href={`/shop?venus=${top}`} className={cn(chip, "border-hairline hover:border-gold")}>{t("shopSign", { sign: ts(top) })} →</Link>
            </div>
          </section>
        )}
        {cfg.advice !== false && (
          <VenusAdvice wear={wear} all={all} gender={gender} mine={myVenus} lead={top} presets={cfg.signLooks}
            onWear={(slugs) => { setWorn(slugs); setFocus(slugs[0] ?? null); setMode("3d"); }}
            onSwap={(out, into) => { setWorn((w) => w.map((x) => (x === out.slug ? into.slug : x))); setFocus(into.slug); }} />
        )}
        {looks.length > 0 && (
          <section>
            <p className="text-[11px] tracking-[0.22em] text-muted uppercase">{t("savedLooks")}</p>
            <ul className="hov-noscrollbar mt-3 flex gap-2 overflow-x-auto">
              {looks.map((l) => (
                <li key={l.id} className="inline-flex shrink-0 items-center rounded-full border border-hairline text-xs">
                  <button type="button" onClick={() => loadLook(l)} className="py-2 pl-4">{l.name} <span className="text-muted">· {l.worn.length}</span></button>
                  <button type="button" aria-label={t("remove")} onClick={() => { const n = looks.filter((x) => x.id !== l.id); setLooks(n); write(LOOKS, n); }} className="px-3 py-2 text-muted hover:text-ink">×</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <p className="text-[11px] tracking-[0.22em] text-muted uppercase">{t("mannequin")}</p>
          <div className="mt-3 inline-flex rounded-full border border-hairline p-1">
            {(["female", "male"] as const).map((g) => (
              <button key={g} type="button" onClick={() => { if (g !== gender) { setGender(g); setFocus(null); } }} aria-pressed={gender === g} className={cn("rounded-full px-5 py-2.5 text-[11px] tracking-[0.16em] uppercase transition-colors", gender === g ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{t(`gender.${g}`)}</button>
            ))}
          </div>
          <div className="mt-3 ml-0 inline-flex rounded-full border border-hairline p-1 sm:ml-3">
            {MANNEQUIN_STYLES.filter((m) => m !== "scan" || cfg.scans).map((m) => (
              <button key={m} type="button" onClick={() => { setSculpt(m); setMode("3d"); }} aria-pressed={sculpt === m} className={cn("rounded-full px-5 py-2.5 text-[11px] tracking-[0.16em] uppercase transition-colors", sculpt === m ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{t(`sculpt.${m}`)}</button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {(Object.keys(FINISHES) as MannequinFinish[]).map((f) => (
              <button key={f} type="button" onClick={() => setFinish(f)} aria-pressed={finish === f} title={t(`finish.${f}`)} className="group flex flex-col items-center gap-1.5">
                <span className={cn("h-10 w-10 rounded-full ring-1 ring-black/15 transition-all", finish === f ? "scale-110 shadow-[0_0_0_3px_var(--color-bg),0_0_0_5px_var(--color-gold)]" : "group-hover:scale-105")} style={{ background: f === "gold" ? "linear-gradient(135deg,#F3DFA6,#B98A3E)" : FINISHES[f].color }} />
                <span className={cn("text-[11px] tracking-[0.07em] uppercase", finish === f ? "text-ink" : "text-muted")}>{t(`finish.${f}`)}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <p className="text-[11px] tracking-[0.22em] text-muted uppercase">{t("pose")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {POSES.map((p) => (
              <button key={p} type="button" onClick={() => { setPose(p); setMode("3d"); }} aria-pressed={pose === p} className={cn(chip, pose === p ? "border-ink bg-ink text-bg" : "border-hairline text-muted hover:text-ink")}>{t(`poses.${p}`)}</button>
            ))}
          </div>
          <p className="mt-5 text-[11px] tracking-[0.22em] text-muted uppercase">{t("focus")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {FOCUSES.map((f) => (
              <button key={f} type="button" onClick={() => { setMode("3d"); mq.current?.focus(f); }} className={cn(chip, "border-hairline text-muted hover:text-ink")}>{t(`focuses.${f}`)}</button>
            ))}
          </div>
          {sculpt === "scan" && (
            <>
              <p className="mt-5 text-[11px] tracking-[0.22em] text-muted uppercase">{t("motion")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {FIT_MOTIONS.map((m) => (
                  <button key={m} type="button" onClick={() => { setMotion(m); setMode("3d"); }} aria-pressed={motion === m} className={cn(chip, motion === m ? "border-ink bg-ink text-bg" : "border-hairline text-muted hover:text-ink")}>{t(`motions.${m}`)}</button>
                ))}
              </div>
            </>
          )}
        </section>
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="text-[11px] tracking-[0.22em] text-muted uppercase">{t("pieces")}</p>
            {worn.length > 0 && <button type="button" onClick={() => { setWorn([]); setFocus(null); setMode("3d"); }} className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{t("undress")}</button>}
          </div>
          <div className="hov-noscrollbar mt-3 flex gap-2 overflow-x-auto">
            {(["all", "clothes", "extras", "mine"] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] tracking-[0.14em] uppercase", filter === f ? "border-gold bg-gold/15" : "border-hairline text-muted")}>{t(`filter.${f}`)}{f === "mine" && mine.length ? ` · ${mine.length}` : ""}</button>
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {/* Your own piece: photograph it, it is cut out and worn. */}
            <li className={cn(!cfg.ownPieces && "hidden")}>
              <button type="button" onClick={() => setSheet(true)} className="group flex h-full min-h-[190px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gold/60 bg-gold/5 p-4 text-center transition-colors hover:bg-gold/10">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/60 text-gold transition-transform group-hover:scale-110">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
                </span>
                <span className="font-display text-lg leading-tight">{t("mineAdd")}</span>
                <span className="text-[11px] leading-snug text-muted">{t("mineHelp")}</span>
              </button>
            </li>
            {list.map((g, i) => {
              const on = worn.includes(g.slug);
              const own = g.id.startsWith("mine-");
              return (
                <li key={g.slug} className="relative" style={{ animation: `hov-card .6s ${Math.min(i, 8) * 50}ms both` }}>
                  <button type="button" onClick={() => toggle(g)} aria-pressed={on} className={cn("group relative block w-full overflow-hidden rounded-2xl border text-left transition-all duration-300", on ? "border-gold shadow-[0_18px_40px_-24px_rgba(201,164,106,.9)]" : "border-hairline hover:border-ink/40")}>
                    <span className="relative block aspect-[4/5] bg-[#EFE9DF]">
                      {g.packshot ? <Image src={g.packshot} alt="" fill sizes="(min-width: 640px) 200px, 45vw" unoptimized={g.packshot.startsWith("data:")} className="object-cover transition-transform duration-700 group-hover:scale-105" /> : <span className="absolute inset-6 rounded-xl" style={{ background: g.color }} />}
                      {on && <span className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-gold text-sm text-black">✓</span>}
                      {(g.is_sample || own) && <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] tracking-[0.09em] text-white uppercase">{t(own ? "yoursTag" : "sample")}</span>}
                      {g.renders?.[gender]?.front && <span className="absolute bottom-2 left-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] tracking-[0.09em] text-black uppercase">{t("photo")}</span>}
                    </span>
                    <span className="block p-3">
                      <span className="block text-[11px] tracking-[0.11em] text-muted uppercase">{t(`cat.${g.category}`)}</span>
                      <span className="mt-0.5 block font-display text-base leading-tight">{gname(g, locale)}</span>
                    </span>
                  </button>
                  {own && <button type="button" onClick={() => dropMine(g)} aria-label={t("delete")} title={t("delete")} className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-bg text-xs text-muted hover:text-ink">×</button>}
                </li>
              );
            })}
          </ul>
          {list.length === 0 && (
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-dashed border-hairline p-5">
              <span className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-surface"><Image src={photos[gender]} alt="" fill sizes="56px" className="object-cover" /></span>
              <p className="text-sm text-muted">{t(filter === "mine" ? "mineEmpty" : "empty")}</p>
            </div>
          )}
        </section>
        {focused && (
          <section className="rounded-2xl border border-hairline p-5">
            <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t(`cat.${focused.category}`)}{focused.style?.[locale] || focused.style?.en ? ` · ${focused.style?.[locale] || focused.style?.en}` : ""}</p>
            <p className="mt-1 font-display text-2xl leading-tight">{gname(focused, locale)}</p>
            {(focused.note?.[locale] || focused.note?.en) && <p className="mt-2 text-sm leading-relaxed text-muted">{focused.note?.[locale] || focused.note?.en}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {canPhoto && <button type="button" onClick={() => setMode(mode === "photo" ? "3d" : "photo")} className={cn(chip, "border-ink bg-ink text-bg")}>{mode === "photo" ? t("back3d") : t("seePhoto")}</button>}
              {focused.product_slug && <Link href={`/shop/${focused.product_slug}`} className={cn(chip, "border-hairline hover:border-gold")}>{t("toPiece")} →</Link>}
            </div>
          </section>
        )}
        <p className="text-xs leading-relaxed text-muted">{t("about")}</p>
      </div>
      {sheet && <PieceSheet onClose={() => setSheet(false)} onAdd={(g) => { setSheet(false); addMine(g); }} />}
    </div>
  );
}
