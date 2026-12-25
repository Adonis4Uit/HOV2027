"use client";
import { NumInput } from "@/components/ui/NumInput";
import { Icon, ICON_NAMES, type IconName } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { cn } from "@/lib/cn";
import { SHAPE_CLIP, SPHERE_SETS, TRIGGERS } from "@/lib/dock-styles";
import { DOCK_DEFAULT, DOCK_SPACING, type FloatDock } from "@/lib/settings";
import { IconPicker } from "./IconPicker";
import { IconUpload } from "./IconUpload";

const L = {
  it: { spheres: "Stile delle sfere", trigger: "Pulsante che apre il menu", shape: "Forma", icon: "Icona al centro", anim: "Animazione", speed: "Velocità", open: "Come escono le sfere", preset: "Modello", auto: "come il modello",
    shapes: { circle: "Cerchio", square: "Quadrato morbido", diamond: "Rombo", hex: "Esagono" }, anims: { pulse: "Pulsazione", spin: "Anello che gira", breathe: "Respiro", orbit: "Pianeta in orbita", glow: "Bagliore", none: "Ferma" }, speeds: { slow: "Lenta", normal: "Normale", fast: "Veloce" }, opens: { spring: "Molla", fade: "Dissolvenza", zoom: "Zoom", cascade: "Cascata" } },
  en: { spheres: "Sphere style", trigger: "Button that opens the menu", shape: "Shape", icon: "Centre icon", anim: "Animation", speed: "Speed", open: "How the spheres come out", preset: "Model", auto: "as the model",
    shapes: { circle: "Circle", square: "Soft square", diamond: "Diamond", hex: "Hexagon" }, anims: { pulse: "Pulse", spin: "Turning ring", breathe: "Breathing", orbit: "Planet in orbit", glow: "Glow", none: "Still" }, speeds: { slow: "Slow", normal: "Normal", fast: "Fast" }, opens: { spring: "Spring", fade: "Fade", zoom: "Zoom", cascade: "Cascade" } },
  pl: { spheres: "Styl kul", trigger: "Przycisk otwierający menu", shape: "Kształt", icon: "Ikona w środku", anim: "Animacja", speed: "Szybkość", open: "Jak wychodzą kule", preset: "Model", auto: "jak model",
    shapes: { circle: "Koło", square: "Miękki kwadrat", diamond: "Romb", hex: "Sześciokąt" }, anims: { pulse: "Puls", spin: "Obracający się pierścień", breathe: "Oddech", orbit: "Planeta na orbicie", glow: "Blask", none: "Bez ruchu" }, speeds: { slow: "Wolno", normal: "Normalnie", fast: "Szybko" }, opens: { spring: "Sprężyna", fade: "Przenikanie", zoom: "Zoom", cascade: "Kaskada" } },
};

const chip = (on: boolean) => cn("rounded-lg border px-3 py-2 text-xs transition", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");
const centre = (icon: string, cls: string) => /^https?:/.test(icon) ? <NavIcon url={icon} className={cls} /> : (ICON_NAMES as string[]).includes(icon) ? <Icon name={icon as IconName} className={cls} /> : <span className="font-display text-lg leading-none">{icon}</span>;

export function DockStyleEditor({ dock, setDock, locale }: { dock: FloatDock; setDock: (f: (d: FloatDock) => FloatDock) => void; locale: string }) {
  const t = L[(locale in L ? locale : "en") as keyof typeof L];
  const tr = dock.trigger ?? {};
  const setTr = (p: Record<string, string | undefined>) => setDock((d) => ({ ...d, trigger: { ...d.trigger, ...p } }));
  return (
    <div className="mt-6 space-y-6 border-t border-black/10 pt-6 dark:border-white/10">
      <div>
        <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.spheres}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {SPHERE_SETS.map((s) => (
            <button key={s.id} type="button" onClick={() => setDock((d) => ({ ...d, sphereSet: s.id }))} className={cn(chip((dock.sphereSet ?? "gold") === s.id), "flex flex-col items-center gap-2 py-3")}>
              <span className="flex gap-1">{(["venus", "star", "shop"] as IconName[]).map((n) => (
                <span key={n} className={cn("relative flex h-7 w-7 items-center justify-center", s.shape === "circle" && "rounded-full", s.shape === "square" && "rounded-[30%]")} style={{ background: s.img ? `url(/_next/image?url=${encodeURIComponent(s.img)}&w=64&q=75) center / 125% no-repeat` : s.bg, clipPath: s.shape === "diamond" ? SHAPE_CLIP.diamond : undefined, color: s.icon }}><Icon name={n} className="relative h-3.5 w-3.5" /></span>
              ))}</span>
              {s.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.trigger} · {t.preset}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {TRIGGERS.map((p) => (
            <button key={p.id} type="button" onClick={() => setDock((d) => ({ ...d, trigger: { preset: p.id } }))} className={cn(chip((tr.preset ?? "venus") === p.id), "flex flex-col items-center gap-2 py-3")}>
              <span className={cn("flex h-10 w-10 items-center justify-center", p.shape === "circle" && "rounded-full")} style={{ background: p.img ? `url(/_next/image?url=${encodeURIComponent(p.img)}&w=96&q=75) center / 125% no-repeat` : p.bg, color: p.fg, clipPath: p.img ? undefined : SHAPE_CLIP[p.shape] }}>{centre(p.icon, "h-5 w-5")}</span>
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.shape}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTr({ shape: undefined })} className={chip(!tr.shape)}>{t.auto}</button>
            {(Object.keys(t.shapes) as (keyof typeof t.shapes)[]).map((k) => <button key={k} type="button" onClick={() => setTr({ shape: k })} className={chip(tr.shape === k)}>{t.shapes[k]}</button>)}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.icon}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setTr({ icon: undefined })} className={chip(!tr.icon)}>{t.auto}</button>
            <IconPicker value={tr.icon} onChange={(v) => setTr({ icon: v })} glyphs label={t.icon} />
            <IconUpload value={/^https?:/.test(tr.icon ?? "") ? tr.icon : undefined} onChange={(u) => setTr({ icon: u })} locale={locale} />
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.anim}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTr({ anim: undefined })} className={chip(!tr.anim)}>{t.auto}</button>
            {(Object.keys(t.anims) as (keyof typeof t.anims)[]).map((k) => <button key={k} type="button" onClick={() => setTr({ anim: k })} className={chip(tr.anim === k)}>{t.anims[k]}</button>)}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.speed}</p>
          <div className="flex flex-wrap gap-2">{(Object.keys(t.speeds) as (keyof typeof t.speeds)[]).map((k) => <button key={k} type="button" onClick={() => setTr({ speed: k })} className={chip((tr.speed ?? "normal") === k)}>{t.speeds[k]}</button>)}</div>
          <p className="mt-4 mb-2 text-xs text-black/55 dark:text-white/55">{t.open}</p>
          <div className="flex flex-wrap gap-2">{(Object.keys(t.opens) as (keyof typeof t.opens)[]).map((k) => <button key={k} type="button" onClick={() => setDock((d) => ({ ...d, openAnim: k }))} className={chip((dock.openAnim ?? "spring") === k)}>{t.opens[k]}</button>)}</div>
        </div>
      </div>
      <DockSpacing dock={dock} setDock={setDock} locale={locale} />
    </div>
  );
}

const SP = {
  it: { title: "Distanze", lead: "Lascia 0 per la distanza automatica del tipo di apertura scelto.", gap: "Dal pulsante alla prima icona", spacing: "Tra un'icona e l'altra", curve: "Curva / raggio in più", reset: "Distanze predefinite", all: "Tutto il menu a ventaglio come all'origine", auto: "auto" },
  en: { title: "Distances", lead: "Leave 0 for the automatic distance of the chosen opening.", gap: "From the button to the first icon", spacing: "Between one icon and the next", curve: "Curve / extra radius", reset: "Default distances", all: "The whole fan menu as at the start", auto: "auto" },
  pl: { title: "Odstępy", lead: "Zostaw 0, aby użyć odstępu automatycznego dla wybranego otwarcia.", gap: "Od przycisku do pierwszej ikony", spacing: "Między ikonami", curve: "Łuk / dodatkowy promień", reset: "Domyślne odstępy", all: "Całe menu wachlarz jak na początku", auto: "auto" },
};
function DockSpacing({ dock, setDock, locale }: { dock: FloatDock; setDock: (f: (d: FloatDock) => FloatDock) => void; locale: string }) {
  const t = SP[locale as keyof typeof SP] ?? SP.en;
  const auto = DOCK_SPACING[dock.layout ?? "rise"];
  const rows: [keyof Pick<FloatDock, "gap" | "spacing" | "curve">, string, number, number][] = [["gap", t.gap, 80, auto.gap], ["spacing", t.spacing, 90, auto.spacing], ["curve", t.curve, 160, auto.curve]];
  return (
    <div className="mt-6 border-t border-black/10 pt-5 dark:border-white/10">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <p className="text-xs font-medium tracking-[0.12em] text-black/55 uppercase dark:text-white/55">{t.title}</p>
        <button type="button" onClick={() => setDock((d) => ({ ...d, gap: 0, spacing: 0, curve: 0 }))} className="ml-auto rounded-full border border-black/15 px-3 py-1 text-xs dark:border-white/20">↺ {t.reset}</button>
        <button type="button" onClick={() => setDock(() => ({ ...DOCK_DEFAULT, layout: "rise", labels: true, sphereSet: "gold", trigger: { preset: "venus" }, openAnim: "spring", gap: 0, spacing: 0, curve: 0 }))} className="rounded-full border border-black/15 px-3 py-1 text-xs dark:border-white/20">↺ {t.all}</button>
      </div>
      <p className="mb-3 text-xs text-black/50 dark:text-white/50">{t.lead}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {rows.map(([k, label, max, a]) => (
          <label key={k} className="block text-xs">
            <span className="mb-1 block text-black/60 dark:text-white/60">{label}: <b>{dock[k] || `${t.auto} ${a}`}</b> px</span>
            <NumInput type="range" min={0} max={max} value={dock[k] ?? 0} onChange={(e) => { const v = Number(e.target.value); setDock((d) => ({ ...d, [k]: v })); }} className="w-full accent-[#B08D57]" />
          </label>
        ))}
      </div>
    </div>
  );
}
