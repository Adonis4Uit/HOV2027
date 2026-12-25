"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState, useTransition } from "react";
import { HERO_VIDEOS, VIDEO_PICKS, type VideoPick } from "@/lib/hero-videos";
import { DevicePreview } from "./DevicePreview";
import { TextsEditor, type TextEntry } from "./TextsEditor";
import type { AuthPages } from "@/lib/auth-pages-type";
import { PageVideosEditor } from "./PageVideosEditor";
import type { PageVideos } from "@/lib/page-videos";
import { Icon, type IconName } from "@/components/icons/Icon";
import { IconPicker } from "./IconPicker";
import { IconUpload } from "./IconUpload";
import { NavIcon } from "@/components/icons/NavIcon";
import { Link } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { FOOTER_DEFAULT, NAV_DEFAULT, NAV_EXTRA_DEFAULT, PAYMENT_DEFAULT, PAYMENT_FILES, type FooterCol, type L, type NavItem, type PaymentMethod } from "@/lib/site-structure";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";
import { uploadMedia } from "@/lib/files/upload";

const LANGS: L[] = ["pl", "en", "it"];
type Defaults = { nav: Record<string, Record<L, string>>; footer: Record<string, Record<L, string>> };
type Tab = "nav" | "footer" | "pay" | "hero" | "auth" | "more";
/** «Login and account» tab: texts in the three languages. */
/** «Video set» texts. */
const VS = {
  it: { title: "Set dei video", lead: "Come per le immagini: scegli lo stile dei video di tutto il sito (home e pagine che hanno un video). «Su misura» = le scelte fatte una per una qui sotto.", custom: "Su misura", d1: "Moderno", d2: "Classico", d3: "Classico moderno", mix: "Mix", mixH: "uno stile per ogni pagina" },
  en: { title: "Video set", lead: "As for pictures: pick the style of the videos of the whole site (home and the pages that have a video). «Custom» = the choices made one by one below.", custom: "Custom", d1: "Modern", d2: "Classic", d3: "Modern classic", mix: "Mix", mixH: "a style per page" },
  pl: { title: "Zestaw wideo", lead: "Jak przy obrazach: wybierz styl wideo całej strony (strona główna i strony z wideo). «Własny» = wybory zrobione pojedynczo poniżej.", custom: "Własny", d1: "Nowoczesny", d2: "Klasyczny", d3: "Nowoczesna klasyka", mix: "Mix", mixH: "styl dla każdej strony" },
};
const AT = {
  it: { tab: "Accesso e account", lead: "Le pagine di accesso, registrazione e password (sito e HOV APP): cosa si vede e i testi. Ogni interruttore si salva da solo.", pic: "Immagine accanto al modulo (computer)", band: "Fascia con l'immagine sopra il modulo (telefono)", kicker: "Riga piccola sopra il titolo", lead2: "Frase sotto il titolo", texts: "Testi delle pagine", img: "Cambia l'immagine (Immagini › Copertine delle pagine › auth)", oauth: "Accesso con Google, Facebook, Apple (HOV APP › Accesso)", all: "Tutti i testi del sito" },
  en: { tab: "Login and account", lead: "The sign-in, sign-up and password pages (site and HOV APP): what shows and the texts. Every switch saves by itself.", pic: "Picture beside the form (computer)", band: "Picture band above the form (phone)", kicker: "Small line above the title", lead2: "Sentence under the title", texts: "Texts of the pages", img: "Change the picture (Images › Page covers › auth)", oauth: "Sign-in with Google, Facebook, Apple (HOV APP › Sign-in)", all: "All the site's texts" },
  pl: { tab: "Logowanie i konto", lead: "Strony logowania, rejestracji i hasła (strona i HOV APP): co widać i teksty. Każdy przełącznik zapisuje się sam.", pic: "Zdjęcie obok formularza (komputer)", band: "Pas ze zdjęciem nad formularzem (telefon)", kicker: "Mała linia nad tytułem", lead2: "Zdanie pod tytułem", texts: "Teksty stron", img: "Zmień zdjęcie (Obrazy › Okładki stron › auth)", oauth: "Logowanie przez Google, Facebook, Apple (HOV APP › Logowanie)", all: "Wszystkie teksty strony" },
};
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
  menu,
}: {
  d: AdminDict;
  locale: string;
  initial: { nav: NavItem[]; navExtra: NavItem[]; footer: FooterCol[]; payments: PaymentMethod[]; heroVideo: string; videoSet?: VideoPick; pageVideos?: PageVideos; authPages?: AuthPages; authTexts?: TextEntry[] };
  defaults: Defaults;
  /** Show a single tab without the tab bar (Admin › Menus). */
  only?: Tab;
  /** Which menu list to show (Admin › Menus keeps the computer menu and the extra phone entries apart). */
  menu?: "main" | "extra";
}) {
  const t = d.siteEd;
  const at = AT[(locale in AT ? locale : "en") as keyof typeof AT];
  const vs = VS[(locale in VS ? locale : "en") as keyof typeof VS];
  const [vset, setVset] = useState<VideoPick>(initial.videoSet ?? "custom");
  const [ap, setAp] = useState<AuthPages | undefined>(initial.authPages);
  const apSet = (k: keyof AuthPages) => { if (!ap) return; const v = { ...ap, [k]: !ap[k] }; setAp(v); save("auth_pages", v); };
  const [tab, setTab] = useState<Tab>(only ?? "nav");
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
        <div className={cn("hov-tabs hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1", only && "hidden")}>
          {(["nav", "footer", "pay", "hero", ...(initial.authPages ? ["auth"] : []), "more"] as Tab[]).map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-1.5 text-sm transition", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
              {k === "auth" ? at.tab : t[`tab${k === "nav" ? "Nav" : k === "footer" ? "Footer" : k === "pay" ? "Pay" : k === "hero" ? "Hero" : "More"}` as "tabNav"]}
            </button>
          ))}
        </div>
        {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}

        {tab === "nav" && (
          <>
            {menu !== "extra" && <ItemsEditor title={t.main} items={initial.nav} fallback={NAV_DEFAULT} defaults={defaults.nav} d={d} pending={pending} onSave={(v) => save("nav", v)} withIcon nested locale={locale} />}
            {menu !== "main" && <ItemsEditor title={t.extra} items={initial.navExtra} fallback={NAV_EXTRA_DEFAULT} defaults={defaults.nav} d={d} pending={pending} onSave={(v) => save("nav_extra", v)} withIcon />}
          </>
        )}
        {tab === "footer" && <FooterEditor cols={initial.footer} defaults={defaults.footer} d={d} pending={pending} onSave={(v) => save("footer", v)} locale={locale} />}
        {tab === "pay" && <PaymentsEditor methods={initial.payments} d={d} pending={pending} onSave={(v) => save("payment_methods", v)} />}
        {tab === "hero" && (
          <Card title={vs.title}>
            <p className="text-sm text-black/60 dark:text-white/60">{vs.lead}</p>
            <a href={`/${locale}/admin/media?v=video`} className="mt-2 inline-block text-sm text-[#8A6A33] underline underline-offset-4 dark:text-[#C6A15B]">{({ it: "Gestione completa: Immagini e video › Video (Home e una pagina per scheda) →", en: "Full manager: Images and video › Video (Home and one page per tab) →", pl: "Pełne zarządzanie: Obrazy i wideo › Wideo (strona główna i jedna strona na kartę) →" } as Record<string, string>)[locale] ?? "Images and video › Video →"}</a>
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 sm:grid-cols-5 dark:border-white/15">
              {VIDEO_PICKS.map((k) => (
                <button key={k} type="button" disabled={pending} onClick={() => { setVset(k); save("video_set", k); }} className={cn("min-w-0 truncate rounded-xl px-3 py-2 text-sm transition", vset === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/65 hover:bg-black/5 dark:text-white/65")} title={k === "mix" ? vs.mixH : undefined}>
                  {vs[k]}
                </button>
              ))}
            </div>
          </Card>
        )}
        {tab === "hero" && (
          <Card title={t.tabHero}>
            <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {HERO_VIDEOS.map((v) => (
                <button key={v.key} type="button" disabled={pending} onClick={() => save("hero_video", v.key)} className={cn("group overflow-hidden rounded-xl border-2 text-left transition", initial.heroVideo === v.key ? "border-[#B08D57] shadow-[0_10px_30px_-12px_rgba(176,141,87,.7)]" : "border-transparent hover:border-black/20")}>
                  <span className="relative block aspect-[4/5] bg-[#0C0B0D]">
                    {v.src ? (
                      <video src={v.src} poster={v.poster ?? undefined} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" style={{ objectPosition: v.focus }} />
                    ) : v.key === "random" ? (
                      <span className="grid h-full grid-cols-2 gap-0.5">{HERO_VIDEOS.filter((x) => x.poster).slice(0, 4).map((x) => <img key={x.key} src={x.poster!} alt="" className="h-full w-full object-cover" />)}</span>
                    ) : (
                      <img src="/media/hero/hero-trench-eclipse.jpg" alt="" className="h-full w-full object-cover" />
                    )}
                    {v.src && <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{vs[v.set ?? "d2"]}</span>}
                    {initial.heroVideo === v.key && <span className="absolute top-2 right-2 rounded-full bg-[#B08D57] px-2 py-0.5 text-[10px] tracking-[0.15em] text-black uppercase">✓</span>}
                  </span>
                  <span className="block p-3 text-sm">{v.label[(locale as "pl" | "en" | "it")] ?? v.label.en}</span>
                </button>
              ))}
            </div>
          </Card>
        )}
        {tab === "hero" && <PageVideosEditor locale={locale} initial={initial.pageVideos ?? {}} />}
        {tab === "auth" && ap && (
          <>
            <Card>
              <p className="text-sm text-black/60 dark:text-white/60">{at.lead}</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {(["pic", "band", "kicker", "lead"] as (keyof AuthPages)[]).map((k) => (
                  <li key={k}>
                    <button type="button" disabled={pending} onClick={() => apSet(k)} aria-pressed={ap[k]} className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-black/10 px-3 py-2.5 text-left dark:border-white/15">
                      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", ap[k] ? "bg-[#C6A15B]" : "bg-black/20 dark:bg-white/20")}>
                        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", ap[k] ? "left-[22px]" : "left-0.5")} />
                      </span>
                      <span className="min-w-0 flex-1 text-sm">{k === "lead" ? at.lead2 : at[k]}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {([["/admin/media", at.img, "upload"], ["/admin/hovapp", at.oauth, "lock"], ["/admin/content", at.all, "edit"]] as const).map(([href, label, icon]) => (
                  <Link key={href} href={href} className="flex min-w-0 items-center gap-3 rounded-lg border border-black/10 p-3 text-sm transition hover:border-[#B08D57] dark:border-white/15">
                    <Icon name={icon as IconName} className="h-5 w-5 shrink-0 text-[#B08D57]" /> <span className="min-w-0 flex-1">{label}</span> <span>→</span>
                  </Link>
                ))}
              </div>
            </Card>
            <h2 className="pt-2 text-lg">{at.texts}</h2>
            <TextsEditor entries={initial.authTexts ?? []} d={d} lang={locale} initialNs="Auth" />
          </>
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
      <aside className="hidden 2xl:sticky 2xl:top-[calc(var(--admin-top,0px)+1.5rem)] 2xl:block 2xl:self-start">
        <DevicePreview src={`/${locale}`} title={t.preview} locale={locale} initial={menu === "main" ? "desktop" : "phone"} frameRef={frame} />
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
          <input value={value?.[l] ?? ""} placeholder={placeholder?.[l] ?? ""} onChange={(e) => onChange({ ...value, [l]: e.target.value })} className={cn(inputClass, "h-10 pl-8")} />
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
        <input value={item.href} onChange={(e) => set({ ...item, href: e.target.value.trim() })} placeholder="/shop" title={t.hrefHelp} className={cn(inputClass, "h-10 min-w-0 flex-1 basis-full font-mono sm:basis-40")} />
        {withIcon && (
          <IconPicker value={item.icon} label="" onChange={(v) => set({ ...item, icon: v as IconName, iconUrl: undefined })} />
        )}
        {withIcon && <IconUpload value={item.iconUrl} onChange={(iconUrl) => set({ ...item, iconUrl })} locale={locale} />}
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={item.visible !== false} onChange={(e) => set({ ...item, visible: e.target.checked })} className="accent-[#B08D57]" /> {t.visible}</label>
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={!!item.shopOnly} onChange={(e) => set({ ...item, shopOnly: e.target.checked })} className="accent-[#B08D57]" /> {t.shopOnly}</label>
      </div>
    </div>
  );
}

const SUB = {
  it: { in: "dentro", del: "Elimina", sure: "Tocca ancora per eliminare", add: "Aggiungi una voce qui dentro", make: "Trasforma in colonna: aggiungi voci qui dentro", col: "Colonna", title: "Sottomenu", hint: "Una sottovoce con altre voci dentro diventa una colonna con titolo, in un pannello largo. Le sottovoci si aprono sotto la voce quando ci passi sopra col mouse (computer); il menu del telefono ha le sue voci, in «Menu telefono e tablet»." },
  en: { in: "inside", del: "Delete", sure: "Tap again to delete", add: "Add an entry in here", make: "Make it a column: add entries in here", col: "Column", title: "Sub-menu", hint: "A sub-entry with entries inside becomes a titled column of a wide panel. Sub-entries open under the entry on hover (computer); the phone menu has its own entries, in «Phone and tablet menu»." },
  pl: { in: "w środku", del: "Usuń", sure: "Dotknij ponownie, aby usunąć", add: "Dodaj pozycję tutaj", make: "Zamień w kolumnę: dodaj pozycje w środku", col: "Kolumna", title: "Podmenu", hint: "Podpozycja z pozycjami w środku staje się kolumną z tytułem w szerokim panelu. Podpozycje otwierają się pod pozycją po najechaniu myszą (komputer); menu telefonu ma własne pozycje, w «Menu telefonu i tabletu»." },
} as const;

type Shared = { defaults: Record<string, Record<L, string>>; d: AdminDict; withIcon?: boolean; locale?: string };
/** One entry of a menu: a closed line with its name; open, its fields and what is inside it. */
function Entry({ it, i, n, set, up, down, remove, children, ...p }: Shared & { it: NavItem; i: number; n: number; set: (v: NavItem) => void; up: () => void; down: () => void; remove: () => void; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false), [ask, setAsk] = useState(false), l = (p.locale ?? "en") as L, name = it.label?.[l]?.trim() || (it.key && p.defaults[it.key]?.[l]) || it.label?.en || it.href, ts = SUB[l] ?? SUB.en;
  const b = "grid h-11 w-10 shrink-0 place-items-center rounded-md text-black/50 hover:bg-black/5 disabled:opacity-20 dark:text-white/60 dark:hover:bg-white/10";
  return (
    <div className={cn("min-w-0 rounded-xl border border-black/10 bg-white dark:border-white/15 dark:bg-white/[0.03]", it.visible === false && "opacity-55")}>
      <div className="flex min-w-0 items-center gap-0.5 p-1">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left hover:bg-black/[0.03] dark:hover:bg-white/5">
          {p.withIcon && <NavIcon name={it.icon} url={it.iconUrl} className="h-5 w-5 shrink-0 text-[#B08D57]" />}
          <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{name}</span><span className="block truncate font-mono text-[11px] text-black/50 dark:text-white/50">{it.href}{it.children?.length ? ` · ${it.children.length} ${ts.in}` : ""}</span></span>
        </button>
        <button type="button" disabled={i === 0} onClick={up} className={b} aria-label="↑"><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
        <button type="button" disabled={i === n - 1} onClick={down} className={b} aria-label="↓"><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-black/10 p-3 dark:border-white/10">
          <ItemFields item={it} set={set} {...p} />
          {children}
          <button type="button" onClick={() => (ask ? remove() : setAsk(true))} onBlur={() => setAsk(false)} className="inline-flex min-h-10 items-center gap-2 text-sm text-red-700 dark:text-red-300"><Icon name="trash" className="h-4 w-4" /> {ask ? ts.sure : ts.del}</button>
        </div>
      )}
    </div>
  );
}

/** The entries inside an entry: a sub-menu, and inside it the titled columns of the wide panel. */
function Inside({ list, set, deep, ...p }: Shared & { list: NavItem[]; set: (v: NavItem[]) => void; /** Its entries may hold others. */ deep: boolean }) {
  const ts = SUB[(p.locale ?? "en") as keyof typeof SUB] ?? SUB.en;
  return (
    <div className="space-y-2 border-l-2 border-[#B08D57]/40 pl-2.5 sm:pl-4">
      {list.length > 0 && <p className="text-[13px] text-black/60 dark:text-white/60">{deep ? ts.title : ts.col}</p>}
      {list.map((c, j) => <Entry key={j} it={c} i={j} n={list.length} set={(v) => set(list.map((x, k) => (k === j ? v : x)))} up={() => set(move(list, j, j - 1))} down={() => set(move(list, j, j + 1))} remove={() => set(list.filter((_, k) => k !== j))} {...p}>{deep && <Inside {...p} deep={false} list={c.children ?? []} set={(kids) => set(list.map((x, k) => (k === j ? { ...x, children: kids.length ? kids : undefined } : x)))} />}</Entry>)}
      <button type="button" onClick={() => set([...list, { href: "/", label: {}, visible: true }])} className="inline-flex min-h-10 items-center gap-1.5 text-left text-sm text-black/65 underline-offset-4 hover:underline dark:text-white/65"><Icon name="plus" className="h-3.5 w-3.5 shrink-0" /> {deep || list.length ? ts.add : ts.make}</button>
    </div>
  );
}

function ItemsEditor({ title, items: init, fallback, defaults, d, pending, onSave, withIcon, nested, locale }: { title: string; items: NavItem[]; fallback: NavItem[]; defaults: Record<string, Record<L, string>>; d: AdminDict; pending: boolean; onSave: (v: NavItem[]) => void; withIcon?: boolean; /** Entries may hold a sub-menu. */ nested?: boolean; locale?: string }) {
  const t = d.siteEd, ts = SUB[(locale ?? "en") as keyof typeof SUB] ?? SUB.en;
  const [items, setItems] = useState(init);
  const setKids = (i: number, kids: NavItem[]) => setItems(items.map((x, k) => (k === i ? { ...x, children: kids.length ? kids : undefined } : x)));
  return (
    <Card title={title}>
      <div className="space-y-2">
        {items.map((it, i) => (
          <Entry key={i} it={it} i={i} n={items.length} set={(v) => setItems(items.map((x, k) => (k === i ? v : x)))} up={() => setItems(move(items, i, i - 1))} down={() => setItems(move(items, i, i + 1))} remove={() => setItems(items.filter((_, k) => k !== i))} defaults={defaults} d={d} withIcon={withIcon} locale={locale}>
            {nested && <Inside deep list={it.children ?? []} set={(kids) => setKids(i, kids)} defaults={defaults} d={d} withIcon={withIcon} locale={locale} />}
          </Entry>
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

function FooterEditor({ cols: init, defaults, d, pending, onSave, locale }: { locale?: string; cols: FooterCol[]; defaults: Record<string, Record<L, string>>; d: AdminDict; pending: boolean; onSave: (v: FooterCol[]) => void }) {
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
              <Entry key={j} it={it} i={j} n={c.links.length} set={(v) => setCol(i, { ...c, links: c.links.map((x, k) => (k === j ? v : x)) })} up={() => setCol(i, { ...c, links: move(c.links, j, j - 1) })} down={() => setCol(i, { ...c, links: move(c.links, j, j + 1) })} remove={() => setCol(i, { ...c, links: c.links.filter((_, k) => k !== j) })} defaults={defaults} d={d} locale={locale} />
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
    const up = await uploadMedia(path, f);
    if (up.ok) setItems(items.map((x, k) => (k === i ? { ...x, image: up.url } : x)));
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
