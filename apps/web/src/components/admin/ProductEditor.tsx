"use client";
import { isScopeRole, roleOf } from "@/lib/team";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { NumInput } from "@/components/ui/NumInput";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { deleteProduct, notifyVenusMatches, saveProduct, venusMatchCount, type ProductInput } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { adminLang } from "@/lib/admin-print-text";
import { ERAS, OCCASIONS, OCCASION_NAMES, SIZES } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { ImageUploader } from "./ImageUploader";
import { PhotoFill } from "./PhotoFill";
import { PhotoVerdict } from "./PhotoCheck";
import { PriceHint } from "./PriceHint";
import { FlawCard } from "./FlawCard";
import { TaleCard } from "./TaleCard";
import { MendSheet } from "./MendSheet";
import { PieceStoryCard } from "./PieceStoryCard";
import { PieceTextsCard } from "./PieceTextsCard";
import { CONDITIONS, mainLang, pieceStale } from "@/lib/piece-i18n";
import { useToast } from "./Toaster";
import { useLocale } from "next-intl";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

const STATUSES = ["draft", "available", "reserved", "sold"] as const;
const STATUS_DOT: Record<string, string> = { draft: "bg-black/30", available: "bg-emerald-500", reserved: "bg-amber-500", sold: "bg-[#6E2340]" };

/** Editor for one piece: photos, details, both prices, status and the Venus signs it speaks to. */
export function ProductEditor({
  initial,
  d,
  signNames,
  eurRate = 4.3,
  categories,
}: {
  initial: ProductInput;
  d: AdminDict;
  signNames: Record<string, string>;
  eurRate?: number;
  categories: { slug: string; label: string }[];
}) {
  // «Shop only» has neither the AI nor the notices to the members.
  const narrow = isScopeRole(roleOf(useAuth().profile));
  const [p, setP] = useState<ProductInput>(initial);
  const mending = useFeature("mendSheet");
  const [eurManual, setEurManual] = useState(initial.price_eur != null);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter(), occLang = useLocale();
  const toast = useToast();
  const f = d.products.fields;
  const t = d.products;
  const dirty = useMemo(() => JSON.stringify(p) !== JSON.stringify(initial), [p, initial]);
  const autoEur = Math.round((p.price || 0) / eurRate);
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => {
    setMsg("");
    setP((s) => ({ ...s, [k]: v }));
  };
  const toggleSign = (s: string) => set("venus", p.venus.includes(s) ? p.venus.filter((x) => x !== s) : [...p.venus, s]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const cats = categories.some((c) => c.slug === p.category) ? categories : [...categories, { slug: p.category, label: p.category }];
  const sizeIsCustom = !(SIZES as readonly string[]).includes(p.size);

  const save = () =>
    start(async () => {
      const late = pieceStale(p, initial), i18n = late.length ? { ...p.i18n, check: [...new Set([...(p.i18n?.check ?? []), ...late])] } : p.i18n;
      if (i18n !== p.i18n) setP((s) => ({ ...s, i18n }));
      const r = await saveProduct({ ...p, i18n, price_eur: eurManual ? p.price_eur ?? autoEur : null });
      if (r.ok) {
        setMsg(d.common.saved);
        toast(`${p.title || "—"} · ${d.common.saved}${p.images.length ? ` · ${p.images.length} foto` : ""}`);
        if (r.note === "i18n") toast({ pl: "Teksty w pozostałych językach nie zostały zapisane: baza danych czeka na aktualizację.", en: "The texts in the other languages were not saved: the database is waiting for its update.", it: "I testi nelle altre lingue non sono stati salvati: il database aspetta l'aggiornamento." }[adminLang(occLang)], "error");
        if (!p.id && r.id) router.replace(hereAdmin(`/admin/products/${r.id}`));
        else router.refresh();
      } else {
        setMsg(`${d.common.error} (${r.error})`);
        toast(`${d.common.error} (${r.error})`, "error");
      }
    });

  const actions = (
    <>
      <button type="submit" disabled={pending} className={cn(btnPrimary, "flex-1 md:flex-none")}>
        <Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}
      </button>
      {p.id && p.slug && (
        <Link href={`/shop/${p.slug}`} target="_blank" className={btnGhost} aria-label={t.preview}>
          <Icon name="eye" className="h-4 w-4" /> <span className="hidden sm:inline">{t.preview}</span>
        </Link>
      )}
    </>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid grid-cols-1 gap-4 pb-24 xl:grid-cols-[minmax(0,1fr)_360px] xl:pb-0"
    >
      <div className="min-w-0 space-y-4">
        <Card title={f.images}>
          <ImageUploader value={p.images} onChange={(v) => set("images", v)} folder="products" labels={{ upload: d.common.upload, uploading: d.common.uploading, help: t.imagesHelp, setCover: t.setCover, dropHere: t.dropHere }} />
          <PhotoVerdict images={p.images} onChange={(v) => set("images", v)} />
        </Card>

        {!narrow && <PhotoFill p={p} onApply={(x) => { setMsg(""); setP((s) => ({ ...s, ...x })); }} categories={categories} signNames={signNames} />}

        <Card title={t.sDetails}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label={f.title} className="sm:col-span-2">
              <input required value={p.title} onChange={(e) => set("title", e.target.value)} className={cn(inputClass, "h-12 text-lg")} />
            </Field>
            <Field label={f.category}>
              <select value={p.category} onChange={(e) => set("category", e.target.value)} className={inputClass}>
                {cats.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
              </select>
              <Link href="/admin/categories" className="mt-1.5 inline-block text-[11px] text-[#8A6A33] underline-offset-2 hover:underline dark:text-[#C6A15B]">{t.newCategory} →</Link>
            </Field>
            <Field label={f.size}>
              <div className="flex gap-2">
                <select value={sizeIsCustom ? "__other" : p.size} onChange={(e) => set("size", e.target.value === "__other" ? "" : e.target.value)} className={cn(inputClass, sizeIsCustom && "w-28 shrink-0")}>
                  {SIZES.map((x) => <option key={x}>{x}</option>)}
                  <option value="__other">{t.other}</option>
                </select>
                {sizeIsCustom && <input autoFocus value={p.size} onChange={(e) => set("size", e.target.value)} placeholder="IT 42 · 38 EU · 6 UK" className={inputClass} />}
              </div>
            </Field>
            <Field label={f.year}>
              <NumInput type="number" inputMode="numeric" min={1850} max={2100} value={p.year ?? ""} onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)} className={inputClass} />
            </Field>
            <Field label={f.era}>
              <select value={p.era} onChange={(e) => set("era", e.target.value)} className={inputClass}>
                {(ERAS.includes(p.era) ? ERAS : [p.era, ...ERAS]).map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label={f.maker}><input value={p.maker} placeholder={t.makerPh} onChange={(e) => set("maker", e.target.value)} className={inputClass} /></Field>
            <Field label={f.origin}><input value={p.origin} onChange={(e) => set("origin", e.target.value)} className={inputClass} /></Field>
            <Field label={f.fabric}><input value={p.fabric} onChange={(e) => set("fabric", e.target.value)} className={inputClass} /></Field>
            <Field label={f.color}><input value={p.color} onChange={(e) => set("color", e.target.value)} className={inputClass} /></Field>
            <Field label={f.condition}>
              <input value={p.condition} onChange={(e) => set("condition", e.target.value)} className={inputClass} list="hov-conditions" />
              <datalist id="hov-conditions">{CONDITIONS.map((c) => <option key={c.en} value={c[mainLang(p.i18n)]} />)}</datalist>
            </Field>
            <Field label={f.measurements}><input value={p.measurements} onChange={(e) => set("measurements", e.target.value)} placeholder="B 86 · W 66 · H 92 · L 140 cm" className={inputClass} /></Field>
            <Field label={f.note} className="sm:col-span-2"><textarea rows={4} value={p.note} onChange={(e) => set("note", e.target.value)} className={textareaClass} /></Field>
          </div>
        </Card>

        <PieceTextsCard p={p} initial={initial} onChange={(x) => { setMsg(""); setP((s) => ({ ...s, ...x })); }} ai={!narrow} />

        <Card title={f.venus}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {SIGNS.map((s: Sign) => {
              const i = p.venus.indexOf(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSign(s)}
                  aria-pressed={i >= 0}
                  className={cn("flex h-11 items-center gap-2.5 rounded-lg border px-3 text-left text-sm transition", i >= 0 ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:border-black/30 dark:border-white/15")}
                >
                  <Icon name={ZODIAC_ICONS[s]} className="h-5 w-5 shrink-0 text-[#B08D57]" />
                  <span className="flex-1 truncate">{signNames[s]}</span>
                  {i >= 0 && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#B08D57] font-mono text-[10px] text-black">{i + 1}</span>}
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="min-w-0 space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
        <Card title={t.sPrice}>
          <div className="space-y-5">
            <Field label={f.status}>
              <div className="grid grid-cols-2 gap-2">
                {STATUSES.map((s) => (
                  <button key={s} type="button" onClick={() => set("status", s)} aria-pressed={p.status === s} className={cn("flex h-10 items-center gap-2 rounded-lg border px-3 text-sm transition", p.status === s ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 hover:border-black/30 dark:border-white/15")}>
                    <span className={cn("h-2 w-2 rounded-full", STATUS_DOT[s])} />
                    {d.status[s as keyof typeof d.status]}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={f.price}>
              <div className="relative">
                <NumInput type="number" inputMode="numeric" min={0} required value={p.price || ""} onChange={(e) => set("price", Number(e.target.value))} className={cn(inputClass, "pr-12 font-mono text-lg")} />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/45 dark:text-white/45">zł</span>
              </div>
            </Field>
            <PriceHint p={p} onUse={(n) => set("price", n)} />

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">EUR</span>
                <div className="flex rounded-full bg-black/5 p-0.5 text-[11px] dark:bg-white/10">
                  {[false, true].map((m) => (
                    <button key={String(m)} type="button" onClick={() => { setEurManual(m); if (m && p.price_eur == null) set("price_eur", autoEur); }} className={cn("rounded-full px-3 py-1 transition", eurManual === m ? "bg-white shadow-sm dark:bg-[#2A272E]" : "text-black/50 dark:text-white/50")}>
                      {m ? t.eurManual : t.eurAuto}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                {eurManual ? (
                  <NumInput type="number" inputMode="numeric" min={0} value={p.price_eur ?? ""} onChange={(e) => set("price_eur", e.target.value ? Number(e.target.value) : null)} className={cn(inputClass, "pr-10 font-mono text-lg")} />
                ) : (
                  <p className="flex h-10 items-center rounded-md border border-dashed border-black/15 px-3 font-mono text-lg text-black/60 dark:border-white/15 dark:text-white/60">≈ {autoEur}</p>
                )}
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/45 dark:text-white/45">€</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-black/45 dark:text-white/45">{t.eurHelp} · 1 € = {eurRate.toFixed(4)} zł</p>
            </div>
          </div>
        </Card>

        <SaleCard p={p} set={set} />
        <VelvetCard p={p} set={set} />
        <PieceStoryCard p={p} set={set} />
        {mending && p.id && <MendSheet product={p.id} />}
        {p.tale && <TaleCard p={p} set={(v) => set("tale", v)} ai={!narrow} />}
        <FlawCard p={p} set={(v) => set("flaws", v)} ai={!narrow} />

        <Card title={t.sShop}>
          <div className="space-y-5">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2"><Icon name="star" className="h-4 w-4 text-[#B08D57]" /> {f.isNew}</span>
              <input type="checkbox" checked={p.is_new} onChange={(e) => set("is_new", e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2"><Icon name="truck" className="h-4 w-4 text-[#B08D57]" /> {f.fastShip}</span>
              <input type="checkbox" checked={!!p.fast_ship} onChange={(e) => set("fast_ship", e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />
            </label>
            <div><p className="mb-2 text-sm">{{ pl: "Na jaką okazję", en: "Good for", it: "Per quale occasione" }[adminLang(occLang)]}</p><div className="flex flex-wrap gap-1.5">{OCCASIONS.map((o) => { const on = (p.occasions ?? []).includes(o); return <button key={o} type="button" aria-pressed={on} onClick={() => set("occasions", on ? (p.occasions ?? []).filter((x) => x !== o) : [...(p.occasions ?? []), o])} className={cn("min-h-10 rounded-full border px-4 text-sm", on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>{OCCASION_NAMES[adminLang(occLang)][o]}</button>; })}</div></div>
            <Field label={f.slug} help={t.slugHelp}><input value={p.slug ?? ""} onChange={(e) => set("slug", e.target.value)} className={cn(inputClass, "font-mono text-xs")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={f.sort}><NumInput type="number" value={p.sort} onChange={(e) => set("sort", Number(e.target.value))} className={inputClass} /></Field>
              <Field label={f.tone}>
                <select value={p.tone} onChange={(e) => set("tone", e.target.value)} className={inputClass}>{["plum", "ink", "gold", "celeste"].map((x) => <option key={x}>{x}</option>)}</select>
              </Field>
            </div>
          </div>
        </Card>

        <div className="hidden flex-wrap items-center gap-2 xl:flex">{actions}</div>
        {p.id && (
          <button
            type="button"
            className={cn(btnDanger, "w-full justify-start")}
            onClick={() => {
              if (!confirm(d.common.deleteConfirm)) return;
              start(async () => {
                const r = await deleteProduct(p.id!);
                if (r.ok) router.replace(hereAdmin("/admin/products"));
                else setMsg(d.common.error);
              });
            }}
          >
            <Icon name="trash" className="h-4 w-4" /> {d.common.delete}
          </button>
        )}
        {msg && <p role="status" className="hidden text-sm text-[#8A6A33] xl:block dark:text-[#C6A15B]">{msg}</p>}
      </div>

      {/* On phones and tablets the save bar stays at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 py-3 backdrop-blur xl:hidden dark:border-white/10 dark:bg-[#17151A]/95">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          {(msg || dirty) && <span className={cn("mr-auto text-xs", msg ? "text-[#8A6A33] dark:text-[#C6A15B]" : "text-black/50 dark:text-white/50")}>{msg || t.unsaved}</span>}
          {actions}
        </div>
      </div>
    </form>
  );
}

const SL = {
  pl: { starts: "Początek (opcjonalnie)", label: "Nazwa promocji (opcjonalnie)", labelPh: "np. Black Friday", scheduled: "Zaplanowana: zacznie się", running: "Trwa", title: "Wyprzedaż", price: "Cena promocyjna PLN", eur: "Cena promocyjna EUR (opcjonalnie)", ends: "Koniec (opcjonalnie)", off: "rabatu", clear: "Usuń promocję", help: "Na stronie pojawi się plakietka z rabatem, przekreślona cena i odliczanie. Puste = bez promocji.", invalid: "Cena promocyjna musi być niższa niż cena." },
  en: { starts: "Starts (optional)", label: "Sale name (optional)", labelPh: "e.g. Black Friday", scheduled: "Scheduled: starts", running: "Running", title: "Sale", price: "Sale price PLN", eur: "Sale price EUR (optional)", ends: "Ends (optional)", off: "off", clear: "Remove sale", help: "The site shows a discount tag, the old price struck through and a countdown. Empty = no sale.", invalid: "The sale price must be lower than the price." },
  it: { starts: "Inizio (facoltativo)", label: "Nome dello sconto (facoltativo)", labelPh: "es. Black Friday", scheduled: "Programmato: inizia", running: "In corso", title: "Saldo", price: "Prezzo scontato PLN", eur: "Prezzo scontato EUR (facoltativo)", ends: "Fine (facoltativa)", off: "di sconto", clear: "Togli lo sconto", help: "Sul sito appaiono l'etichetta con lo sconto, il prezzo barrato e il conto alla rovescia. Vuoto = nessuno sconto.", invalid: "Il prezzo scontato deve essere più basso del prezzo." },
};

/** Sale price for one piece: quick percentages, optional end date, live preview of the discount. */
function SaleCard({ p, set }: { p: ProductInput; set: <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => void }) {
  const loc = useLocale();
  const L = SL[(loc in SL ? loc : "en") as keyof typeof SL];
  const sale = p.sale_price ?? null;
  const off = sale && p.price ? Math.round((1 - sale / p.price) * 100) : 0;
  const toLocal = (iso: string | null | undefined) => {
    if (!iso) return "";
    const d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  return (
    <Card title={L.title} className={cn(sale ? "border-[#6E2340]/40" : "")}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {[10, 20, 30, 40, 50].map((pct) => (
            <button key={pct} type="button" disabled={!p.price} onClick={() => set("sale_price", Math.round(p.price * (1 - pct / 100)))} className={cn("h-8 rounded-full border px-3 font-mono text-xs transition", off === pct ? "border-[#6E2340] bg-[#6E2340] text-white" : "border-black/10 hover:border-black/30 dark:border-white/15")}>
              −{pct}%
            </button>
          ))}
        </div>
        <Field label={L.price}>
          <div className="relative">
            <NumInput type="number" inputMode="numeric" min={0} value={sale ?? ""} onChange={(e) => set("sale_price", e.target.value ? Number(e.target.value) : null)} className={cn(inputClass, "pr-12 font-mono text-lg", sale != null && sale >= p.price ? "border-red-500" : null)} />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-black/45 dark:text-white/45">zł</span>
          </div>
        </Field>
        {sale != null && sale >= p.price && <p className="text-xs text-red-700">{L.invalid}</p>}
        {off > 0 && (
          <p className="flex items-center gap-2 text-sm">
            <span className="rounded bg-[#6E2340] px-2 py-0.5 font-mono text-xs font-semibold text-white">−{off}%</span>
            <span className="font-mono text-black/45 line-through dark:text-white/45">{p.price} zł</span>
            <span className="font-mono font-semibold">{sale} zł</span>
          </p>
        )}
        {sale != null && (
          <>
            <Field label={L.eur}>
              <NumInput type="number" inputMode="numeric" min={0} value={p.sale_price_eur ?? ""} onChange={(e) => set("sale_price_eur", e.target.value ? Number(e.target.value) : null)} className={cn(inputClass, "font-mono")} />
            </Field>
            <Field label={L.label}>
              <input value={p.sale_label ?? ""} maxLength={40} placeholder={L.labelPh} onChange={(e) => set("sale_label", e.target.value || null)} className={inputClass} />
            </Field>
            <Field label={L.starts}>
              <input type="datetime-local" value={toLocal(p.sale_starts_at)} onChange={(e) => set("sale_starts_at", e.target.value ? new Date(e.target.value).toISOString() : null)} className={inputClass} />
            </Field>
            <Field label={L.ends}>
              <input type="datetime-local" value={toLocal(p.sale_ends_at)} onChange={(e) => set("sale_ends_at", e.target.value ? new Date(e.target.value).toISOString() : null)} className={inputClass} />
            </Field>
            {p.sale_starts_at && Date.parse(p.sale_starts_at) > Date.now() ? (
              <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">{L.scheduled} {new Date(p.sale_starts_at).toLocaleString()}</p>
            ) : (
              off > 0 && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">● {L.running}</p>
            )}
            <button type="button" onClick={() => { set("sale_price", null); set("sale_price_eur", null); set("sale_ends_at", null); set("sale_starts_at", null); set("sale_label", null); }} className="text-xs text-red-700 hover:underline dark:text-red-300">{L.clear}</button>
          </>
        )}
        <p className="text-[11px] leading-relaxed text-black/45 dark:text-white/45">{L.help}</p>
      </div>
    </Card>
  );
}

const VL = {
  it: { title: "Velvet Rope e Venus match", on: "Nascosto dietro la Velvet Rope", onHint: "Non appare nello shop: si vede solo su /velvet con il codice o per le Veneri scelte.", code: "Codice di accesso", codePh: "es. SCORPIO-NIGHT", signs: "Visibile da sole per queste Veneri", until: "Diventa pubblico il", untilHint: "Vuoto = resta nascosto finché non lo togli.", alerts: "Avviso Venus match", alertsHint: "Email ai membri con questa Venere che hanno attivato gli avvisi (una sola volta per capo).", members: "iscritti con questa Venere", sent: "già avvisati", send: "Invia avviso", sentOk: "Avvisi inviati", save: "Salva prima il capo e mettilo Disponibile." },
  en: { title: "Velvet Rope and Venus match", on: "Hidden behind the Velvet Rope", onHint: "Not in the shop: seen only on /velvet with the code or by the chosen Venus signs.", code: "Access code", codePh: "e.g. SCORPIO-NIGHT", signs: "Open by themselves to these Venus signs", until: "Becomes public on", untilHint: "Empty = stays hidden until you switch it off.", alerts: "Venus match alert", alertsHint: "E-mail to members with this Venus who turned alerts on (once per piece).", members: "members with this Venus", sent: "already told", send: "Send the alert", sentOk: "Alerts sent", save: "Save the piece first and make it Available." },
  pl: { title: "Velvet Rope i Venus match", on: "Ukryte za Velvet Rope", onHint: "Nie ma go w sklepie: widać je tylko na /velvet z kodem albo dla wybranych Wenus.", code: "Kod dostępu", codePh: "np. SCORPIO-NIGHT", signs: "Otwarte same dla tych Wenus", until: "Publiczne od", untilHint: "Puste = ukryte, dopóki go nie wyłączysz.", alerts: "Alert Venus match", alertsHint: "E-mail do członków z tą Wenus, którzy włączyli alerty (raz na rzecz).", members: "członków z tą Wenus", sent: "już powiadomionych", send: "Wyślij alert", sentOk: "Alerty wysłane", save: "Najpierw zapisz rzecz i ustaw Dostępne." },
};

function VelvetCard({ p, set }: { p: ProductInput; set: <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => void }) {
  const narrow = isScopeRole(roleOf(useAuth().profile));
  const loc = useLocale();
  const L = VL[(loc in VL ? loc : "en") as keyof typeof VL];
  const toast = useToast();
  const [count, setCount] = useState<{ members: number; sent: number } | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (p.id) void venusMatchCount(p.id).then(setCount);
  }, [p.id]);
  const toLocal = (iso: string | null | undefined) => {
    if (!iso) return "";
    const d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  const signs = p.velvet_signs ?? [];
  return (
    <Card title={L.title} className={cn(p.velvet ? "border-[#6E2340]/40" : "")}>
      <div className="space-y-5">
        <label className="flex cursor-pointer items-start justify-between gap-3 text-sm">
          <span>{L.on}<span className="mt-1 block text-[11px] text-black/45 dark:text-white/45">{L.onHint}</span></span>
          <input type="checkbox" checked={!!p.velvet} onChange={(e) => set("velvet", e.target.checked)} className="mt-1" />
        </label>
        {p.velvet && (
          <>
            <Field label={L.code}>
              <input value={p.velvet_code ?? ""} maxLength={40} placeholder={L.codePh} onChange={(e) => set("velvet_code", e.target.value.toUpperCase() || null)} className={cn(inputClass, "font-mono tracking-widest")} />
            </Field>
            <div>
              <p className="mb-2 text-xs text-black/55 dark:text-white/55">{L.signs}</p>
              <div className="flex flex-wrap gap-1.5">
                {SIGNS.map((s: Sign) => (
                  <button key={s} type="button" onClick={() => set("velvet_signs", signs.includes(s) ? signs.filter((x) => x !== s) : [...signs, s])} className={cn("flex h-9 w-9 items-center justify-center border transition", signs.includes(s) ? "border-[#6E2340] bg-[#6E2340] text-white" : "border-black/15 dark:border-white/15")} title={s}>
                    <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
            <Field label={L.until}>
              <input type="datetime-local" value={toLocal(p.velvet_until)} onChange={(e) => set("velvet_until", e.target.value ? new Date(e.target.value).toISOString() : null)} className={inputClass} />
              <p className="mt-1.5 text-[11px] text-black/45 dark:text-white/45">{L.untilHint}</p>
            </Field>
          </>
        )}
        {!narrow && <div className="border-t border-black/10 pt-4 dark:border-white/10">
          <p className="text-sm">{L.alerts}</p>
          <p className="mt-1 text-[11px] text-black/45 dark:text-white/45">{L.alertsHint}</p>
          {p.id && p.status === "available" ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {count && <span className="text-xs text-black/55 dark:text-white/55">{count.members} {L.members} · {count.sent} {L.sent}</span>}
              <button
                type="button"
                disabled={pending || !count || count.members - count.sent <= 0}
                onClick={() => start(async () => {
                  const r = await notifyVenusMatches(p.id!);
                  if (r.ok) { toast(`${L.sentOk}: ${r.sent}`); setCount(await venusMatchCount(p.id!)); } else toast(r.error, "error");
                })}
                className={btnGhost}
              >
                {L.send}
              </button>
            </div>
          ) : (
            <p className="mt-3 text-xs text-black/45 dark:text-white/45">{L.save}</p>
          )}
        </div>}
      </div>
    </Card>
  );
}
