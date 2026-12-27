"use client";
/**
 * Reports shop (AI generators): the cards of the products saved in Admin › AI › Generators and the order form.
 * Used on the site (/reports, also embedded in other pages with `only`) and in the HOV APP (/hovapp/reports, `app`).
 * The numbers of the report are computed here (lib/gen › genCalc) and sent with the order; the AI writes the text on
 * the server (edge function hov-gen) and the reader follows it in /account/reports/<id> (or /hovapp/reports/<id>).
 */
import { usePayRule } from "@/components/ui/SiteUi";
import { pointsOn } from "@/lib/pay-rule";
import { EmergencyNote, useClosed } from "@/components/ui/EmergencyNote";
import { lightImg } from "@/lib/light-img";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { genCalc, gl, type GenProduct } from "@/lib/gen";
import { genAgain, genGet, genOrder, genPremium, genStart, type GenAgain, type GenPremium } from "@/lib/gen-client";
import { YearLater } from "./YearLater";

type Item = [string, GenProduct];
const SITE = {
  card: "group flex flex-col overflow-hidden border border-hairline bg-bg transition-colors hover:border-gold",
  kick: "text-[11px] tracking-[0.22em] text-gold uppercase",
  ink: "text-ink",
  mute: "text-muted",
  btn: "inline-flex min-h-12 items-center justify-center gap-2 bg-ink px-5 text-center text-[11px] leading-tight tracking-[0.2em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-50",
  ghost: "inline-flex min-h-11 items-center justify-center gap-2 border border-hairline px-4 text-center text-[11px] leading-tight tracking-[0.18em] uppercase hover:border-ink",
  field: "w-full border border-hairline bg-bg px-3 py-2.5 text-sm outline-none focus:border-ink",
  panel: "bg-bg text-ink",
  chip: "border border-hairline",
  chipOn: "border-ink bg-ink text-bg",
};
const APP = {
  card: "group flex flex-col overflow-hidden rounded-3xl border border-[color:var(--app-gold)]/35 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.8))]",
  kick: "text-[11px] tracking-[0.22em] text-[color:var(--app-gold)] uppercase",
  ink: "text-[color:var(--app-ink)]",
  mute: "text-[color:var(--app-ink)]/60",
  btn: "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-5 text-center text-[11px] leading-tight tracking-[0.18em] text-[#1A0410] uppercase disabled:opacity-50",
  ghost: "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-center text-[11px] leading-tight tracking-[0.16em] text-[color:var(--app-ink)] uppercase",
  field: "w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-[color:var(--app-ink)] outline-none focus:border-[color:var(--app-gold)]",
  panel: "bg-[rgb(var(--app-deep))] text-[color:var(--app-ink)]",
  chip: "rounded-full border border-white/15",
  chipOn: "rounded-full border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[#1A0410]",
};

export function ReportShop({ items, currency = "PLN", app = false, launch = true, compact = false }: { items: Item[]; currency?: "PLN" | "EUR"; app?: boolean; launch?: boolean; compact?: boolean }) {
  const t = useTranslations("Reports");
  const locale = useLocale();
  const K = app ? APP : SITE, byPoints = pointsOn(usePayRule(), "report");
  const [open, setOpen] = useState<Item | null>(null), { user } = useAuth(), uid = user?.id;
  // Idea 48: what the member ordered a year ago costs less today; /reports?again=<id> (from the notice) opens the form by itself.
  const [again, setAgain] = useState<GenAgain[]>([]);
  useEffect(() => {
    if (!uid) return setAgain([]);
    let live = true;
    void genAgain().then((l) => {
      if (!live) return;
      setAgain(l);
      const id = new URLSearchParams(window.location.search).get("again"), hit = id ? l.find((x) => x.id === id) : undefined, it = hit && items.find(([k]) => k === hit.product);
      if (it) setOpen((o) => o ?? it);
    });
    return () => { live = false; };
  }, [uid, items]);
  const lessOf = (k: string) => again.find((x) => x.product === k)?.percent ?? 0, less = (n: number, pc: number) => Math.round((n * (100 - pc)) / 100);
  const money = (n: number, c: string) => new Intl.NumberFormat(locale, { style: "currency", currency: c, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const price = (p: GenProduct) => (currency === "EUR" ? p.price.eur : p.price.pln);
  const old = (p: GenProduct) => (currency === "EUR" ? p.price.oldEur : p.price.oldPln);
  if (!items.length) return null;
  return (
    <>
      <EmergencyNote k="pay" app={app} className="mb-6" />
      <YearLater app={app} list={again.flatMap((x) => { const it = items.find(([k]) => k === x.product); if (!it) return []; const p = it[1], free = p.access !== "paid" || price(p) === 0; return [{ ...x, title: gl(p.title, locale), image: p.image || p.icon, was: free ? null : money(price(p), currency), now: free ? null : money(less(price(p), x.percent), currency), open: () => setOpen(it) }]; })} />
      <ul className={cn("grid gap-5", compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3")}>
        {items.map(([k, p]) => {
          const free = p.access !== "paid" || price(p) === 0, pc = free ? 0 : lessOf(k);
          return (
            <li key={k} className={K.card} data-report={k}>
              <div className="relative aspect-[16/10] overflow-hidden bg-[radial-gradient(circle_at_30%_20%,#3a2350,#120d1a)]">
                {(p.image || p.icon) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img {...lightImg(p.image || p.icon, 390)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                )}
                {gl(p.badge, locale) && <span className="absolute top-3 left-3 rounded-full bg-[#C6A15B] px-3 py-1 text-[11px] tracking-[0.14em] text-[#1c1424] uppercase">{gl(p.badge, locale)}</span>}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className={cn("font-display text-2xl leading-tight", K.ink)}>{gl(p.title, locale)}</h3>
                <p className={cn("mt-2 text-sm leading-relaxed", K.mute)}>{gl(p.short, locale)}</p>
                {!compact && (
                  <ul className="mt-4 space-y-1.5">
                    {gl(p.bullets, locale).split("\n").filter(Boolean).slice(0, 5).map((b) => (
                      <li key={b} className={cn("flex gap-2 text-[13px] leading-snug", K.ink)}><Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6A15B]" />{b}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
                  <div className="min-w-0">
                    {free ? (
                      <p className={cn("font-display text-2xl", K.ink)}>{t("free")}</p>
                    ) : (
                      <>
                        {pc > 0 && <p className={cn("text-[13px]", K.mute)}><span className="line-through">{money(price(p), currency)}</span> · −{pc}% {t("again.tag")}</p>}
                        {!pc && launch && old(p) > price(p) && <p className={cn("text-[11px]", K.mute)}><span className="line-through">{money(old(p), currency)}</span> · {t("launch")}</p>}
                        <p className={cn("font-display text-2xl", K.ink)}>{money(less(price(p), pc), currency)}</p>
                        {p.credits > 0 && byPoints && <p className={cn("text-[13px]", K.mute)}>{t("orPay")} {t("credits", { n: less(p.credits, pc) })}</p>}
                      </>
                    )}
                  </div>
                  <button type="button" onClick={() => setOpen([k, p])} className={K.btn}>{free ? t("form.sendFree") : t("buy")}</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {open && <OrderSheet key={open[0]} item={open} again={again.find((x) => x.product === open[0])} currency={currency} app={app} onClose={() => setOpen(null)} />}
    </>
  );
}

function OrderSheet({ item: [key, p], again, currency, app, onClose }: { item: Item; again?: GenAgain; currency: "PLN" | "EUR"; app: boolean; onClose: () => void }) {
  const t = useTranslations("Reports");
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const { user, profile } = useAuth();
  const K = app ? APP : SITE;
  const pc = again?.percent ?? 0, cut = (n: number) => Math.round((n * (100 - pc)) / 100), full = currency === "EUR" ? p.price.eur : p.price.pln, pr = cut(full), rule = usePayRule(), credits = pointsOn(rule, "report") ? cut(p.credits) : 0;
  const free = p.access !== "paid" || (pr === 0 && p.credits === 0);
  const [v, setV] = useState<Record<string, string>>({});
  const [voice, setVoice] = useState("f");
  // The report is written in the language of the site; the reader may pick another.
  const [lang, setLang] = useState(["pl", "en", "it"].includes(locale) ? locale : "pl");
  const [gift, setGift] = useState(false);
  const [g, setG] = useState({ to: "", from: "", message: "" });
  const [inv, setInv] = useState(false);
  const [iv, setIv] = useState({ name: "", tax: "", address: "" });
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState(app && credits > 0 ? "credits" : "transfer");
  const [consent, setConsent] = useState(false);
  // Premium: the reports included this month. Chosen by itself when one is left.
  const [prem, setPrem] = useState<GenPremium | null>(null);
  useEffect(() => { if (user && !free) void genPremium().then((x) => { setPrem(x); if (x && x.left > 0) setMethod("premium"); }); }, [user, free]);
  const included = method === "premium";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(""), closed = useClosed("pay");
  const base = app ? "/hovapp/reports" : "/account/reports";

  useEffect(() => {
    const pf = (profile ?? {}) as { full_name?: string | null; birth_date?: string | null };
    setV((o) => ({ name: pf.full_name ?? "", date: pf.birth_date ?? "", year: String(new Date().getFullYear()), ...o }));
    setEmail(user?.email ?? "");
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = ""; };
  }, [user, profile, onClose]);

  // The details of last year's report, already in the form (the year is always the current one).
  const [filled, setFilled] = useState(false), old = again?.id;
  useEffect(() => {
    if (!old) return;
    let live = true;
    void genGet(old).then((o) => {
      if (!live || !o?.input) return;
      const keep = Object.fromEntries(Object.entries(o.input as Record<string, unknown>).filter(([k, x]) => k !== "calc" && k !== "year" && (typeof x === "string" || typeof x === "number") && String(x).trim()).map(([k, x]) => [k, String(x)]));
      setV((c) => ({ ...c, ...keep }));
      if (["pl", "en", "it"].includes(o.lang)) setLang(o.lang);
      if (["f", "m", "n"].includes(String((o as { voice?: string }).voice))) setVoice(String((o as { voice?: string }).voice));
      setFilled(Object.keys(keep).length > 0);
    });
    return () => { live = false; };
  }, [old]);

  const missing = useMemo(() => p.fields.find((f) => f.req && !String(v[f.k] ?? "").trim()), [p.fields, v]);
  const send = async () => {
    setErr("");
    if (missing) return setErr(t("form.need", { f: gl(missing.l, locale) }));
    if (!consent) return setErr(t("err.consent"));
    setBusy(true);
    // The full birth chart is worked out on the server (cities and time zones live there).
    let calc: Record<string, unknown> = genCalc(p.calc, v);
    if (p.calc === "natal") {
      const cf = p.fields.find((f) => f.t === "city")?.k ?? "city";
      calc = await fetch("/api/natal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: v.date, time: v.time || undefined, cityId: Number(v[`${cf}Id`]) || undefined }) }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    }
    const input: Record<string, unknown> = { ...v, calc };
    const r = await genOrder({ product: key, input, lang, voice, gift: gift && p.gift ? g : null, invoice: inv && !free && !included ? iv : null, consent, method: free ? "free" : method, currency, email });
    if (!r.ok || !r.id) {
      setBusy(false);
      const code = r.need === "credits" ? "credits" : (r.error ?? "");
      return setErr((code === "house_closed_pay" && closed) || (["auth", "consent", "limit", "off", "credits", "email", "net", "premium"].includes(code) ? t(`err.${code}`) : t("err.generic", { e: code || "?" })));
    }
    if (r.status === "paid") await genStart(r.id);
    router.push(`${base}/${r.id}`);
  };

  const label = (s: string, req?: boolean) => <span className={cn("mb-1.5 block text-[11px] tracking-[0.14em] uppercase", K.mute)}>{s}{req ? " *" : ""}</span>;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" onClick={onClose}>
      <div className={cn("max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain p-6 shadow-2xl sm:rounded-2xl", app ? "rounded-t-3xl" : "", K.panel)} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className={K.kick}>{t("kicker")}</p>
            <h2 className="mt-1 font-display text-2xl leading-tight">{gl(p.title, locale)}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t("form.cancel")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/20"><Icon name="close" className="h-4 w-4" /></button>
        </div>
        {!user ? (
          <div className="mt-6">
            <Link href={`${app ? "/hovapp/login" : "/login"}?next=${encodeURIComponent(path)}`} className={cn(K.btn, "w-full")}>{t("form.login")}</Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className={cn("text-[11px] tracking-[0.2em] uppercase", K.mute)}>{t("form.title")}</p>
            {filled && <p className="rounded-xl border border-[#C6A15B]/50 bg-[#C6A15B]/10 px-4 py-3 text-[15px] leading-relaxed">{t("again.filled")}</p>}
            {p.fields.map((f) => (
              <label key={f.k} className="block">
                {label(gl(f.l, locale), f.req)}
                {f.t === "textarea" ? (
                  <textarea rows={f.ph ? 5 : 3} placeholder={f.ph ? gl(f.ph, locale) : undefined} value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value.slice(0, 1200) })} className={K.field} />
                ) : f.t === "city" ? (
                  <CityField value={v[f.k] ?? ""} onPick={(name, id) => setV((o) => ({ ...o, [f.k]: name, [`${f.k}Id`]: id ? String(id) : "" }))} className={K.field} />
                ) : f.t === "select" ? (
                  <select value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className={K.field}>
                    <option value="">—</option>
                    {(f.o ?? []).map((o) => <option key={o.v} value={o.v}>{gl(o.l, locale)}</option>)}
                  </select>
                ) : (
                  <input type={f.t === "date" ? "date" : f.t === "time" ? "time" : f.t === "number" ? "number" : "text"} placeholder={f.ph ? gl(f.ph, locale) : undefined} value={v[f.k] ?? ""} onChange={(e) => setV({ ...v, [f.k]: e.target.value.slice(0, 200) })} className={K.field} />
                )}
                {f.help && <span className={cn("mt-1.5 block text-[12px] leading-snug", K.mute)}>{gl(f.help, locale)}</span>}
              </label>
            ))}
            <div>
              {label(t("form.lang"))}
              <div className="flex flex-wrap gap-2">
                {(["pl", "en", "it"] as const).map((x) => (
                  <button key={x} type="button" aria-pressed={lang === x} onClick={() => setLang(x)} className={cn("min-h-10 px-4 text-[12px]", lang === x ? K.chipOn : K.chip)}>{t(`form.lang_${x}`)}</button>
                ))}
              </div>
            </div>
            {p.voice && (
              <div>
                {label(t("form.voice"))}
                <div className="flex flex-wrap gap-2">
                  {(["f", "m", "n"] as const).map((x) => (
                    <button key={x} type="button" onClick={() => setVoice(x)} className={cn("min-h-10 px-4 text-[12px]", voice === x ? K.chipOn : K.chip)}>{t(x === "f" ? "form.voiceF" : x === "m" ? "form.voiceM" : "form.voiceN")}</button>
                  ))}
                </div>
              </div>
            )}
            {/* Couple reports: how to refer to the other person too (also same-sex couples). */}
            {p.fields.some((f) => f.k === "name2") && (
              <div>
                {label(t("form.voice2", { name: String(v.name2 ?? "").trim() || t("form.other") }))}
                <div className="flex flex-wrap gap-2">
                  {(["f", "m", "n"] as const).map((x) => (
                    <button key={x} type="button" aria-pressed={(v.voice2 ?? "") === x} onClick={() => setV((o) => ({ ...o, voice2: x }))} className={cn("min-h-10 px-4 text-[12px]", (v.voice2 ?? "") === x ? K.chipOn : K.chip)}>{t(x === "f" ? "form.voice2F" : x === "m" ? "form.voice2M" : "form.voice2N")}</button>
                  ))}
                </div>
              </div>
            )}
            {p.gift && (
              <div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} /> <Icon name="gift" className="h-4 w-4 text-[#C6A15B]" /> {t("form.gift")}</label>
                {gift && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input placeholder={t("form.giftTo")} value={g.to} onChange={(e) => setG({ ...g, to: e.target.value.slice(0, 60) })} className={K.field} />
                    <input placeholder={t("form.giftFrom")} value={g.from} onChange={(e) => setG({ ...g, from: e.target.value.slice(0, 60) })} className={K.field} />
                    <textarea rows={2} placeholder={t("form.giftMsg")} value={g.message} onChange={(e) => setG({ ...g, message: e.target.value.slice(0, 300) })} className={cn(K.field, "sm:col-span-2")} />
                  </div>
                )}
              </div>
            )}
            <label className="block">{label(t("form.email"))}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={K.field} /></label>
            {!free && (
              <>
                <div>
                  {label(t("form.method"))}
                  <div className="flex flex-wrap gap-2">
                    {[...(prem && prem.left > 0 ? ["premium"] : []), ...(pr > 0 ? ["transfer", "blik"] : []), ...(credits > 0 ? ["credits"] : [])].map((m) => (
                      <button key={m} type="button" onClick={() => setMethod(m)} className={cn("min-h-10 px-4 text-[12px]", method === m ? K.chipOn : K.chip)}>{t(m === "premium" ? "form.mPremium" : m === "transfer" ? "form.mTransfer" : m === "blik" ? "form.mBlik" : "form.mCredits")}</button>
                    ))}
                  </div>
                  {prem && prem.per > 0 && (prem.active ? <p className={cn("mt-2 text-[12px] leading-snug", K.mute)}>{prem.left > 0 ? t("form.premiumLeft", { n: prem.left }) : t("form.premiumUsed")}</p>
                    : <p className={cn("mt-2 text-[12px] leading-snug", K.mute)}>{t("form.premiumPromo", { n: prem.per })} <Link href="/hovapp/me#premium" className="underline underline-offset-4">{t("form.premiumSee")}</Link></p>)}
                </div>
                {method !== "credits" && !included && (
                  <div>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inv} onChange={(e) => setInv(e.target.checked)} /> {t("form.invoice")}</label>
                    {inv && (
                      <div className="mt-3 grid gap-3">
                        <input placeholder={t("form.invName")} value={iv.name} onChange={(e) => setIv({ ...iv, name: e.target.value.slice(0, 120) })} className={K.field} />
                        <input placeholder={t("form.invTax")} value={iv.tax} onChange={(e) => setIv({ ...iv, tax: e.target.value.slice(0, 30) })} className={K.field} />
                        <input placeholder={t("form.invAddr")} value={iv.address} onChange={(e) => setIv({ ...iv, address: e.target.value.slice(0, 200) })} className={K.field} />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            <label className="flex gap-3 text-[13px] leading-snug"><input type="checkbox" className="mt-0.5 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{free ? t("form.consentFree") : t("form.consent")}</span></label>
            {gl(p.disclaimer, locale) && <p className={cn("text-[11px] leading-snug", K.mute)}>{gl(p.disclaimer, locale)}</p>}
            {!free && (
              <p className="flex items-baseline justify-between border-t border-current/10 pt-3 text-sm">
                <span className={K.mute}>{t("form.total")}</span>
                <span className="font-display text-xl">{pc > 0 && !included && <span className={cn("mr-2 text-[15px] line-through", K.mute)}>{method === "credits" ? p.credits : new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(full)}</span>}{included ? t("form.included") : method === "credits" ? t("credits", { n: credits }) : new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(pr)}</span>
              </p>
            )}
            {err && <p className="text-sm text-[#d9477a]" aria-live="polite">{err}</p>}
            <button type="button" disabled={busy} onClick={() => void send()} className={cn(K.btn, "w-full")}>
              {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="check" className="h-4 w-4" />}
              {free ? t("form.sendFree") : t("form.send")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** A birth place: type, pick a city from the list (GeoNames, /api/cities); the id gives the time zone and coordinates. */
function CityField({ value, onPick, className }: { value: string; onPick: (name: string, id: number | null) => void; className: string }) {
  const [q, setQ] = useState(value);
  const [list, setList] = useState<{ id: number; name: string; country: string; region: string }[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const s = q.trim();
    if (s.length < 2) return setList([]);
    const id = window.setTimeout(() => void fetch(`/api/cities?q=${encodeURIComponent(s)}`).then((r) => r.json()).then((d) => setList(d.cities ?? [])).catch(() => setList([])), 220);
    return () => window.clearTimeout(id);
  }, [q]);
  return (
    <span className="relative block">
      <input type="text" value={q} autoComplete="off" onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 150)} onChange={(e) => { setQ(e.target.value.slice(0, 120)); onPick(e.target.value.slice(0, 120), null); setOpen(true); }} className={className} />
      {open && list.length > 0 && (
        <span className="absolute inset-x-0 top-full z-20 mt-1 block max-h-56 overflow-y-auto rounded-xl border border-black/10 bg-white text-left text-sm text-[#17151A] shadow-xl">
          {list.map((c) => (
            <button key={c.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { const n = `${c.name}, ${c.region ? `${c.region}, ` : ""}${c.country}`; setQ(n); onPick(n, c.id); setOpen(false); }} className="block w-full px-3 py-2 text-left hover:bg-black/5">
              {c.name} <span className="text-xs opacity-60">{c.region ? `${c.region}, ` : ""}{c.country}</span>
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
