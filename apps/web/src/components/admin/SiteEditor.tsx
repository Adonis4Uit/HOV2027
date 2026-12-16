"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { IconUpload } from "./IconUpload";
import { Link } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { FOOTER_DEFAULT, NAV_DEFAULT, NAV_EXTRA_DEFAULT, PAYMENT_DEFAULT, PAYMENT_FILES, type FooterCol, type L, type NavItem, type PaymentMethod } from "@/lib/site-structure";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const LANGS: L[] = ["pl", "en", "it"];
type Defaults = { nav: Record<string, Record<L, string>>; footer: Record<string, Record<L, string>> };
type Tab = "nav" | "footer" | "pay" | "hero" | "more";
const ICONS: IconName[] = ["shop", "venus", "matrix", "drops", "atelier", "journal", "calculator", "numerology", "tarot", "reading", "account", "star", "heart", "gift", "globe", "moon", "sun", "plus", "social", "users", "search", "eye", "bag", "mail", "lock", "shield"];

const move = <T,>(arr: T[], i: number, j: number) => {
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  const [x] = next.splice(i, 1);
  next.splice(j, 0, x!);
  return next;
};

/** One place for the site's structure: menus, footer, payment marks and the hero video, with a live preview. */
export function SiteEditor({
  d,
  locale,
  initial,
  defaults,
  only,
}: {
  d: AdminDict;
  locale: string;
  initial: { nav: NavItem[]; navExtra: NavItem[]; footer: FooterCol[]; payments: PaymentMethod[]; heroVideo: string };
  defaults: Defaults;
  /** Show a single tab without the tab bar (Admin › Menus). */
  only?: Tab;
}) {
  const t = d.siteEd;
  const [tab, setTab] = useState<Tab>(only ?? "nav");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const frame = useRef<HTMLIFrameElement>(null);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const save = (key: string, value: unknown) =>
    start(async () => {
      const r = await setSetting(key, value);
      setMsg(r.ok ? d.common.saved : `${d.common.error} (${(r as { error?: string }).error})`);
      if (r.ok) setTimeout(() => frame.current?.contentWindow?.location.reload(), 400);
    });

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="min-w-0 space-y-4">
        <div className={cn("hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1", only && "hidden")}>
          {(["nav", "footer", "pay", "hero", "more"] as Tab[]).map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-1.5 text-sm transition", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
              {t[`tab${k === "nav" ? "Nav" : k === "footer" ? "Footer" : k === "pay" ? "Pay" : k === "hero" ? "Hero" : "More"}` as "tabNav"]}
            </button>
          ))}
        </div>
        {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}

        {tab === "nav" && (
          <>
            <ItemsEditor title={t.main} items={initial.nav} fallback={NAV_DEFAULT} defaults={defaults.nav} d={d} pending={pending} onSave={(v) => save("nav", v)} withIcon nested locale={locale} />
            <ItemsEditor title={t.extra} items={initial.navExtra} fallback={NAV_EXTRA_DEFAULT} defaults={defaults.nav} d={d} pending={pending} onSave={(v) => save("nav_extra", v)} withIcon />
          </>
        )}
        {tab === "footer" && <FooterEditor cols={initial.footer} defaults={defaults.footer} d={d} pending={pending} onSave={(v) => save("footer", v)} />}
        {tab === "pay" && <PaymentsEditor methods={initial.payments} d={d} pending={pending} onSave={(v) => save("payment_methods", v)} />}
        {tab === "hero" && (
          <Card title={t.tabHero}>
            <div className="grid gap-4 sm:grid-cols-3">
              {([["still", "/media/hero/hero-loop.mp4", t.heroStill], ["halo", "/media/hero/hero-loop-halo.mp4", t.heroHalo], ["none", "", t.heroNone]] as const).map(([k, src, label]) => (
                <button key={k} type="button" disabled={pending} onClick={() => save("hero_video", k)} className={cn("overflow-hidden rounded-xl border-2 text-left transition", initial.heroVideo === k ? "border-[#B08D57]" : "border-transparent hover:border-black/20")}>
                  <span className="relative block aspect-[4/5] bg-[#0C0B0D]">
                    {src ? <video src={src} autoPlay muted loop playsInline className="h-full w-full object-cover" /> : <img src="/media/hero/hero-trench-eclipse.jpg" alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="block p-3 text-sm">{label}</span>
                </button>
              ))}
            </div>
          </Card>
        )}
        {tab === "more" && (
          <Card>
            <div className="grid gap-2 sm:grid-cols-2">
              {([["/admin/content", t.moreTexts, "edit"], ["/admin/media", t.moreImages, "upload"], ["/admin/settings", t.moreContacts, "mail"], ["/admin/pages", d.nav.pages, "reading"], ["/admin/categories", d.nav.categories, "filter"], ["/admin/settings", t.moreSettings, "settings"]] as const).map(([href, label, icon]) => (
                <Link key={label} href={href} className="flex items-center gap-3 rounded-lg border border-black/10 p-4 text-sm transition hover:border-[#B08D57] dark:border-white/15">
                  <Icon name={icon as IconName} className="h-5 w-5 text-[#B08D57]" /> {label} <span className="ml-auto">→</span>
                </Link>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Live preview */}
      <aside className="hidden 2xl:sticky 2xl:top-6 2xl:block 2xl:self-start">
        <div className="mb-3 flex items-center gap-2">
          <p className="mr-auto text-[11px] font-medium tracking-[0.12em] text-black/50 uppercase dark:text-white/50">{t.preview}</p>
          {(["mobile", "desktop"] as const).map((x) => (
            <button key={x} type="button" onClick={() => setDevice(x)} className={cn("rounded-full px-3 py-1 text-xs", device === x ? "bg-black/10 dark:bg-white/15" : "text-black/50")}>{t[x]}</button>
          ))}
          <button type="button" onClick={() => frame.current?.contentWindow?.location.reload()} className="rounded-full px-3 py-1 text-xs text-black/50 hover:bg-black/5">{t.reload}</button>
        </div>
        <div className="overflow-hidden rounded-[22px] border-[6px] border-[#17151A] bg-white shadow-xl">
          <div className={cn("relative origin-top-left", device === "mobile" ? "h-[760px] w-full" : "h-[760px] w-[1280px] scale-[0.334]")} style={device === "desktop" ? { height: 2276 } : undefined}>
            <iframe ref={frame} src={`/${locale}`} title={t.preview} className="h-full w-full border-0" />
          </div>
        </div>
      </aside>
    </div>
  );
}

function Row({ children, onUp, onDown, onRemove, first, last }: { children: React.ReactNode; onUp: () => void; onDown: () => void; onRemove: () => void; first: boolean; last: boolean }) {
  return (
    <div className="flex gap-2 rounded-lg border border-black/[0.08] bg-black/[0.015] p-3 dark:border-white/10 dark:bg-white/[0.02]">
      <div className="flex flex-col justify-center gap-1">
        <button type="button" disabled={first} onClick={onUp} className="rounded p-1 text-black/40 hover:bg-black/5 disabled:opacity-20" aria-label="up"><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
        <button type="button" disabled={last} onClick={onDown} className="rounded p-1 text-black/40 hover:bg-black/5 disabled:opacity-20" aria-label="down"><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
      <button type="button" onClick={onRemove} className="self-start rounded p-1.5 text-black/40 hover:bg-red-50 hover:text-red-700" aria-label="remove"><Icon name="trash" className="h-4 w-4" /></button>
    </div>
  );
}

function LabelInputs({ value, placeholder, onChange }: { value?: Partial<Record<L, string>>; placeholder?: Record<L, string>; onChange: (v: Partial<Record<L, string>>) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {LANGS.map((l) => (
        <label key={l} className="relative">
          <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 font-mono text-[10px] text-black/35 uppercase">{l}</span>
          <input value={value?.[l] ?? ""} placeholder={placeholder?.[l] ?? ""} onChange={(e) => onChange({ ...value, [l]: e.target.value })} className={cn(inputClass, "h-9 pl-8 text-sm")} />
        </label>
      ))}
    </div>
  );
}

function ItemFields({ item, set, defaults, d, withIcon, locale }: { item: NavItem; set: (v: NavItem) => void; defaults: Record<string, Record<L, string>>; d: AdminDict; withIcon?: boolean; locale?: string }) {
  const t = d.siteEd;
  return (
    <div className="space-y-2">
      <LabelInputs value={item.label} placeholder={item.key ? defaults[item.key] : undefined} onChange={(label) => set({ ...item, label })} />
      <div className="flex flex-wrap items-center gap-2">
        <input value={item.href} onChange={(e) => set({ ...item, href: e.target.value.trim() })} placeholder="/shop" title={t.hrefHelp} className={cn(inputClass, "h-9 min-w-40 flex-1 font-mono text-xs")} />
        {withIcon && (
          <select value={item.icon ?? ""} onChange={(e) => set({ ...item, icon: (e.target.value || undefined) as IconName })} className={cn(inputClass, "h-9 w-32 text-xs")}>
            <option value="">—</option>
            {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        )}
        {withIcon && <IconUpload value={item.iconUrl} onChange={(iconUrl) => set({ ...item, iconUrl })} locale={locale} />}
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={item.visible !== false} onChange={(e) => set({ ...item, visible: e.target.checked })} className="accent-[#B08D57]" /> {t.visible}</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={!!item.shopOnly} onChange={(e) => set({ ...item, shopOnly: e.target.checked })} className="accent-[#B08D57]" /> {t.shopOnly}</label>
      </div>
    </div>
  );
}

const SUB = {
  it: { add: "Aggiungi una sottovoce", title: "Sottomenu", hint: "Le sottovoci si aprono sotto la voce quando ci passi sopra col mouse (computer); nel menu del telefono restano voci normali, subito dopo la voce madre." },
  en: { add: "Add a sub-entry", title: "Sub-menu", hint: "Sub-entries open under the entry on hover (computer); in the phone menu they stay ordinary entries, right after their parent." },
  pl: { add: "Dodaj podpozycję", title: "Podmenu", hint: "Podpozycje otwierają się pod pozycją po najechaniu myszą (komputer); w menu telefonu pozostają zwykłymi pozycjami, zaraz po pozycji nadrzędnej." },
} as const;

function ItemsEditor({ title, items: init, fallback, defaults, d, pending, onSave, withIcon, nested, locale }: { title: string; items: NavItem[]; fallback: NavItem[]; defaults: Record<string, Record<L, string>>; d: AdminDict; pending: boolean; onSave: (v: NavItem[]) => void; withIcon?: boolean; /** Entries may hold a sub-menu. */ nested?: boolean; locale?: string }) {
  const t = d.siteEd, ts = SUB[(locale ?? "en") as keyof typeof SUB] ?? SUB.en;
  const [items, setItems] = useState(init);
  const setKids = (i: number, kids: NavItem[]) => setItems(items.map((x, k) => (k === i ? { ...x, children: kids.length ? kids : undefined } : x)));
  return (
    <Card title={title}>
      <div className="space-y-2">
        {items.map((it, i) => (
          <Row key={i} first={i === 0} last={i === items.length - 1} onUp={() => setItems(move(items, i, i - 1))} onDown={() => setItems(move(items, i, i + 1))} onRemove={() => setItems(items.filter((_, k) => k !== i))}>
            <ItemFields item={it} set={(v) => setItems(items.map((x, k) => (k === i ? v : x)))} defaults={defaults} d={d} withIcon={withIcon} locale={locale} />
            {nested && (
              <div className="mt-3 space-y-2 border-l-2 border-[#B08D57]/40 pl-3">
                {(it.children ?? []).length > 0 && <p className="text-[10px] font-semibold tracking-[0.16em] text-black/45 uppercase dark:text-white/45">{ts.title}</p>}
                {(it.children ?? []).map((c, j, all) => (
                  <Row key={j} first={j === 0} last={j === all.length - 1} onUp={() => setKids(i, move(all, j, j - 1))} onDown={() => setKids(i, move(all, j, j + 1))} onRemove={() => setKids(i, all.filter((_, k) => k !== j))}>
                    <ItemFields item={c} set={(v) => setKids(i, all.map((x, k) => (k === j ? v : x)))} defaults={defaults} d={d} withIcon={withIcon} locale={locale} />
                  </Row>
                ))}
                <button type="button" onClick={() => setKids(i, [...(it.children ?? []), { href: "/", label: {}, visible: true }])} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-black/20 px-3 text-xs text-black/60 hover:border-black/40 hover:text-black dark:border-white/20 dark:text-white/60"><Icon name="plus" className="h-3.5 w-3.5" /> {ts.add}</button>
              </div>
            )}
          </Row>
        ))}
        <p className="text-[11px] text-black/45 dark:text-white/45">{t.defaultHint} · {t.hrefHelp}{nested ? ` · ${ts.hint}` : ""}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" onClick={() => setItems([...items, { href: "/", label: {}, visible: true }])} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t.addItem}</button>
          <button type="button" disabled={pending} onClick={() => onSave(items)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {d.common.save}</button>
          <button type="button" onClick={() => setItems(fallback)} className="text-xs text-black/45 underline-offset-2 hover:underline">{t.reset}</button>
        </div>
      </div>
    </Card>
  );
}

function FooterEditor({ cols: init, defaults, d, pending, onSave }: { cols: FooterCol[]; defaults: Record<string, Record<L, string>>; d: AdminDict; pending: boolean; onSave: (v: FooterCol[]) => void }) {
  const t = d.siteEd;
  const [cols, setCols] = useState(init);
  const setCol = (i: number, v: FooterCol) => setCols(cols.map((c, k) => (k === i ? v : c)));
  return (
    <div className="space-y-4">
      {cols.map((c, i) => (
        <Card key={i} title={`${t.column} ${i + 1}`}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1"><LabelInputs value={c.title} placeholder={c.key ? defaults[c.key] : undefined} onChange={(title) => setCol(i, { ...c, title })} /></div>
              <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={c.visible !== false} onChange={(e) => setCol(i, { ...c, visible: e.target.checked })} className="accent-[#B08D57]" /> {t.visible}</label>
              <button type="button" disabled={i === 0} onClick={() => setCols(move(cols, i, i - 1))} className="rounded p-1.5 text-black/40 hover:bg-black/5 disabled:opacity-20"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" /></button>
              <button type="button" disabled={i === cols.length - 1} onClick={() => setCols(move(cols, i, i + 1))} className="rounded p-1.5 text-black/40 hover:bg-black/5 disabled:opacity-20"><Icon name="arrow" className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => setCols(cols.filter((_, k) => k !== i))} className="rounded p-1.5 text-black/40 hover:text-red-700"><Icon name="trash" className="h-4 w-4" /></button>
            </div>
            {c.links.map((it, j) => (
              <Row key={j} first={j === 0} last={j === c.links.length - 1} onUp={() => setCol(i, { ...c, links: move(c.links, j, j - 1) })} onDown={() => setCol(i, { ...c, links: move(c.links, j, j + 1) })} onRemove={() => setCol(i, { ...c, links: c.links.filter((_, k) => k !== j) })}>
                <ItemFields item={it} set={(v) => setCol(i, { ...c, links: c.links.map((x, k) => (k === j ? v : x)) })} defaults={defaults} d={d} />
              </Row>
            ))}
            <button type="button" onClick={() => setCol(i, { ...c, links: [...c.links, { href: "/", label: {}, visible: true }] })} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t.addItem}</button>
          </div>
        </Card>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCols([...cols, { title: {}, links: [], visible: true }])} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t.addColumn}</button>
        <button type="button" disabled={pending} onClick={() => onSave(cols)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {d.common.save}</button>
        <button type="button" onClick={() => setCols(FOOTER_DEFAULT)} className="text-xs text-black/45 underline-offset-2 hover:underline">{t.reset}</button>
      </div>
    </div>
  );
}

function PaymentsEditor({ methods: init, d, pending, onSave }: { methods: PaymentMethod[]; d: AdminDict; pending: boolean; onSave: (v: PaymentMethod[]) => void }) {
  const t = d.siteEd;
  const [items, setItems] = useState(init);
  const [busy, setBusy] = useState<number | null>(null);
  const upload = async (i: number, f?: File) => {
    if (!f) return;
    setBusy(i);
    const sb = supabaseBrowser();
    const ext = (f.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `payments/${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
    if (!error) setItems(items.map((x, k) => (k === i ? { ...x, image: sb.storage.from("media").getPublicUrl(path).data.publicUrl } : x)));
    setBusy(null);
  };
  return (
    <Card title={t.tabPay}>
      <div className="space-y-2">
        {items.map((m, i) => {
          const src = m.image || PAYMENT_FILES[m.name.trim().toLowerCase()];
          return (
            <Row key={i} first={i === 0} last={i === items.length - 1} onUp={() => setItems(move(items, i, i - 1))} onDown={() => setItems(move(items, i, i + 1))} onRemove={() => setItems(items.filter((_, k) => k !== i))}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded-md bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.1)]">
                  {src ? <img src={src} alt="" className="h-7 w-[46px] object-contain" /> : <span className="px-1 text-[9px] font-bold text-[#111]">{m.name}</span>}
                </span>
                <input value={m.name} onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} className={cn(inputClass, "h-9 w-40")} aria-label={t.payName} />
                <label className={cn(btnGhost, "h-9 cursor-pointer text-xs")}>
                  <Icon name="upload" className="h-4 w-4" /> {busy === i ? d.common.uploading : t.payImage}
                  <input type="file" accept="image/svg+xml,image/png,image/webp,image/jpeg" hidden onChange={(e) => void upload(i, e.target.files?.[0])} />
                </label>
                {m.image && <button type="button" onClick={() => setItems(items.map((x, k) => (k === i ? { ...x, image: undefined } : x)))} className="text-xs text-black/45 hover:underline">{d.media.reset}</button>}
                <span className="text-[11px] text-black/40">{m.image ? "" : PAYMENT_FILES[m.name.trim().toLowerCase()] ? t.builtinLogo : t.textBadge}</span>
                <label className="ml-auto flex items-center gap-1.5 text-xs"><input type="checkbox" checked={m.visible !== false} onChange={(e) => setItems(items.map((x, k) => (k === i ? { ...x, visible: e.target.checked } : x)))} className="accent-[#B08D57]" /> {t.visible}</label>
              </div>
            </Row>
          );
        })}
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" onClick={() => setItems([...items, { name: "", visible: true }])} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t.addPay}</button>
          <button type="button" disabled={pending} onClick={() => onSave(items.filter((x) => x.name.trim()))} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {d.common.save}</button>
          <button type="button" onClick={() => setItems(PAYMENT_DEFAULT)} className="text-xs text-black/45 underline-offset-2 hover:underline">{t.reset}</button>
        </div>
      </div>
    </Card>
  );
}
