"use client";
import { ClubGifts, useClubGifts } from "./ClubGifts";
import type { ClubGiftsCfg } from "@/lib/perks";
import { EmptyBox } from "@/components/ui/EmptyBox";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ELEMENT_OF, SIGNS, type Element, type Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { usePieceNames } from "@/lib/piece-names";
import { cn } from "@/lib/cn";
import { cleanMeasures, loadMeasures, MEASURE_KEYS, saveMeasures, type Measures } from "@/lib/figure";
import { CLUB_TIERS, clubOf, EASE, fitWord, parseMeasures, type FitWord } from "@/lib/lab";
import { supabaseBrowser } from "@/lib/supabase/client";

const input = "h-11 w-full border border-hairline bg-transparent px-3 text-sm outline-none focus:border-gold";
const btn = "inline-flex h-11 items-center justify-center gap-2 bg-ink px-5 text-[11px] tracking-[0.2em] text-bg uppercase transition hover:bg-plum disabled:opacity-50";
const ghost = "inline-flex h-11 items-center justify-center gap-2 border border-ink px-5 text-[11px] tracking-[0.2em] uppercase transition hover:bg-ink hover:text-bg disabled:opacity-50";

/** The visitor's measures: on the device, and with the profile when signed in (the newest wins on the first visit). */
export function useMeasures() {
  const { user } = useAuth();
  const [m, setM] = useState<Measures>({});
  useEffect(() => {
    const local = loadMeasures();
    setM(local);
    const on = () => setM(loadMeasures());
    window.addEventListener("hov-measures", on);
    if (user && !Object.keys(local).length) {
      void supabaseBrowser().from("profiles").select("measures").eq("id", user.id).maybeSingle().then(({ data }) => {
        const remote = cleanMeasures((data as { measures?: unknown } | null)?.measures);
        if (Object.keys(remote).length) saveMeasures(remote);
      });
    }
    return () => window.removeEventListener("hov-measures", on);
  }, [user]);
  const save = useCallback((next: Measures) => {
    const clean = cleanMeasures(next);
    saveMeasures(clean);
    if (user) void supabaseBrowser().from("profiles").update({ measures: clean } as never).eq("id", user.id).then(() => {}, () => {});
  }, [user]);
  return { m, save };
}

const TONE: Record<FitWord, string> = { tight: "text-red-700 dark:text-red-300", close: "text-amber-700 dark:text-amber-300", easy: "text-emerald-700 dark:text-emerald-300", loose: "text-sky-700 dark:text-sky-300" };

/** Tailoring twin: the piece's own centimetres against the visitor's saved measures, line by line. */
export function MeasureMatch({ measurements }: { measurements: string | null | undefined }) {
  const t = useTranslations("Lab.measures");
  const { m, save } = useMeasures();
  const piece = useMemo(() => {
    const p = parseMeasures(measurements);
    // A bust, waist or hip under 60 cm is a flat measure: double it.
    for (const k of ["bust", "waist", "hips"] as const) if (p[k] && p[k]! < 60) p[k] = p[k]! * 2;
    return p;
  }, [measurements]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState(false);
  const keys = (["bust", "waist", "hips", "shoulders"] as const).filter((k) => piece[k]);
  if (!keys.length) return null;
  const have = keys.filter((k) => m[k]);
  const words = have.map((k) => fitWord(m[k]!, piece[k]!, k));
  const verdict: "twin" | "tailor" | "no" | null = !have.length ? null : words.includes("tight") ? "no" : words.every((w) => w === "easy" || w === "close") ? "twin" : "tailor";
  return (
    <section className="rounded-3xl border border-hairline p-5">
      <p className="flex items-center justify-between gap-3 text-[11px] tracking-[0.19em] text-gold uppercase"><span>{t("kicker")}</span>{verdict && <span className={cn("rounded-full border px-2.5 py-1", verdict === "twin" ? "border-emerald-500/50 text-emerald-700 dark:text-emerald-300" : verdict === "no" ? "border-red-500/50 text-red-700 dark:text-red-300" : "border-amber-500/50 text-amber-700 dark:text-amber-300")}>{t(`verdict.${verdict}`)}</span>}</p>
      <ul className="mt-4 space-y-3">
        {keys.map((k) => {
          const mine = m[k];
          const word = mine ? fitWord(mine, piece[k]!, k) : null;
          const room = mine ? Math.round((piece[k]! - mine) * 10) / 10 : 0;
          const pos = mine ? Math.max(4, Math.min(96, 50 + (room - (EASE[k][0] + EASE[k][1]) / 2) * 4)) : 50;
          return (
            <li key={k}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span>{t(`line.${k}`)} <span className="text-muted">· {t("piece")} {piece[k]} cm{mine ? ` · ${t("you")} ${mine} cm` : ""}</span></span>
                {word && <span className={cn("shrink-0 text-xs", TONE[word])}>{t(`fit.${word}`)} ({room > 0 ? "+" : ""}{room})</span>}
              </div>
              {mine && (
                <div className="relative mt-1.5 h-1.5 rounded-full bg-[linear-gradient(90deg,#B4442F_0%,#D9A441_30%,#3F8F6B_45%,#3F8F6B_60%,#5B8FB9_100%)] opacity-80">
                  <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-ink transition-[left] duration-700" style={{ left: `${pos}%` }} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {(edit || !have.length) ? (
        <form className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); save({ ...m, ...Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, Number(v.replace(",", "."))])) }); setEdit(false); }}>
          {keys.map((k) => (
            <label key={k} className="text-[11px] tracking-[0.13em] text-muted uppercase">{t(`line.${k}`)}
              <input inputMode="decimal" defaultValue={m[k] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} placeholder="cm" className={cn(input, "mt-1")} />
            </label>
          ))}
          <button type="submit" className={cn(btn, "col-span-2 self-end sm:col-span-4")}>{t("save")}</button>
          <p className="col-span-2 text-xs leading-relaxed text-muted sm:col-span-4">{t("privacy")}</p>
        </form>
      ) : (
        <button type="button" onClick={() => setEdit(true)} className="mt-4 border-b border-current text-[11px] tracking-[0.16em] text-muted uppercase hover:text-gold">{t("edit")}</button>
      )}
    </section>
  );
}

/** Solar return: in the member's birthday month, a private code and the pieces chosen for their Sun and Venus. */
export function SolarReturn({ signs, shop }: { signs: Record<string, string>; shop: boolean }) {
  const t = useTranslations("Lab.birthday");
  const loc = useLocale();
  const { user, profile } = useAuth();
  const [code, setCode] = useState<{ code: string; percent: number; ends_at: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const p = profile as (typeof profile & { birth_date?: string | null; sun_sign?: string | null; venus_sign?: string | null }) | null;
  const month = p?.birth_date ? Number(p.birth_date.slice(5, 7)) : null;
  const now = new Date().getMonth() + 1;
  useEffect(() => {
    if (user && month === now) void supabaseBrowser().rpc("birthday_code" as never).then(({ data }) => setCode((data as typeof code) ?? null));
  }, [user, month, now]);
  if (!user) return (
    <section className="rounded-[28px] border border-hairline p-7 md:p-10">
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,3rem)] leading-[0.98]">{t("guestTitle")}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{t("guestText")}</p>
      <Link href="/register?next=/wardrobe" className={cn(btn, "mt-5")}>{t("join")}</Link>
    </section>
  );
  const months = month ? (month - now + 12) % 12 : null;
  const sun = SIGNS.find((s) => s === p?.sun_sign) as Sign | undefined;
  const venus = SIGNS.find((s) => s === p?.venus_sign) as Sign | undefined;
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[#170b16] p-7 text-[#F3ECE0] md:p-10">
      <div aria-hidden className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#C6A15B]/25 blur-3xl" />
      <p className="relative text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("kicker")}</p>
      {code ? (
        <div className="relative">
          <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,3rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{t("text", { percent: code.percent, date: new Intl.DateTimeFormat(loc, { dateStyle: "long" }).format(new Date(new Date(code.ends_at).getTime() - 864e5)) })}</p>
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(code.code); setCopied(true); setTimeout(() => setCopied(false), 1800); }} className="mt-5 inline-flex items-center gap-4 rounded-2xl border border-dashed border-[#C6A15B] px-6 py-4 font-mono text-2xl tracking-[0.3em] text-[#C6A15B]">{code.code}<span className="font-sans text-[11px] tracking-[0.16em] text-white/60 uppercase">{copied ? t("copied") : t("copy")}</span></button>
          {shop && (
            <div className="mt-5 flex flex-wrap gap-2">
              {sun && <Link href={`/shop?venus=${sun}`} className="inline-flex h-11 items-center gap-2 bg-[#C6A15B] px-5 text-[11px] tracking-[0.2em] text-[#17151A] uppercase">{t("forSun", { sign: signs[sun]! })}</Link>}
              {venus && venus !== sun && <Link href={`/shop?venus=${venus}`} className="inline-flex h-11 items-center gap-2 border border-white/30 px-5 text-[11px] tracking-[0.2em] uppercase">{t("forVenus", { sign: signs[venus]! })}</Link>}
            </div>
          )}
        </div>
      ) : (
        <div className="relative">
          <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,3rem)] leading-[0.98]">{month ? t("waitTitle", { n: months ?? 0 }) : t("noDateTitle")}</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{month ? t("waitText") : t("noDateText")}</p>
          {!month && <Link href="/account/profile" className="mt-5 inline-flex h-11 items-center gap-2 bg-[#C6A15B] px-5 text-[11px] tracking-[0.2em] text-[#17151A] uppercase">{t("addDate")}</Link>}
        </div>
      )}
    </section>
  );
}

type Req = { id: string; kind: string; title: string; details: Record<string, string>; status: string; reply: string | null; created_at: string };

/** Treasure hunt and trade-in: a request to the house, and the member's own list with the answers. */
export function Requests({ kind }: { kind: "hunt" | "tradein" }) {
  const t = useTranslations(`Lab.${kind}`);
  const tc = useTranslations("Lab.requests");
  const loc = useLocale();
  const { user } = useAuth();
  const [rows, setRows] = useState<Req[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const fields = kind === "hunt" ? (["maker", "era", "size", "budget"] as const) : (["maker", "era", "condition", "link"] as const);
  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabaseBrowser().from("house_requests" as never).select("id, kind, title, details, status, reply, created_at").eq("user_id", user.id).eq("kind", kind).order("created_at", { ascending: false });
    setRows((data as Req[] | null) ?? []);
  }, [user, kind]);
  useEffect(() => { void load(); }, [load]);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    const title = String(f.get("title") ?? "").trim();
    if (title.length < 2) return;
    const details = Object.fromEntries([...fields, "note"].map((k) => [k, String(f.get(k) ?? "").trim().slice(0, 500)]).filter(([, v]) => v));
    setBusy(true);
    const { error } = await supabaseBrowser().from("house_requests" as never).insert({ user_id: user.id, kind, title: title.slice(0, 160), details } as never);
    setBusy(false);
    setMsg(error ? (error.message.includes("too_many") ? tc("tooMany") : tc("error")) : tc("sent"));
    if (!error) { form.reset(); void load(); }
  };
  const remove = async (id: string) => {
    await supabaseBrowser().from("house_requests" as never).delete().eq("id", id);
    void load();
  };
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <h2 className="font-display text-3xl leading-tight">{t("formTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("formLead")}</p>
        {user ? (
          <form onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] tracking-[0.14em] text-muted uppercase sm:col-span-2">{t("what")}<input name="title" required minLength={2} maxLength={160} placeholder={t("whatHint")} className={cn(input, "mt-1")} /></label>
            {fields.map((k) => (
              <label key={k} className="text-[11px] tracking-[0.14em] text-muted uppercase">{tc(`field.${k}`)}<input name={k} maxLength={200} className={cn(input, "mt-1")} /></label>
            ))}
            <label className="text-[11px] tracking-[0.14em] text-muted uppercase sm:col-span-2">{tc("field.note")}<textarea name="note" rows={3} maxLength={500} className={cn(input, "mt-1 h-auto py-2")} /></label>
            <button type="submit" disabled={busy} className={cn(btn, "sm:col-span-2")}>{busy ? "…" : t("send")}</button>
            {msg && <p className="text-sm text-gold sm:col-span-2">{msg}</p>}
          </form>
        ) : (
          <Link href={`/register?next=/${kind === "hunt" ? "hunt" : "trade-in"}`} className={cn(btn, "mt-6")}>{tc("join")}</Link>
        )}
      </div>
      <div>
        <h2 className="font-display text-3xl leading-tight">{tc("mine")}</h2>
        {!rows.length ? <p className="mt-3 text-sm text-muted">{user ? tc("none") : tc("signIn")}</p> : (
          <ul className="mt-5 space-y-3">
            {rows.map((r) => (
              <li key={r.id} className={cn("rounded-3xl border p-5", r.status === "found" || r.status === "offered" ? "border-gold" : "border-hairline")}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-xl leading-tight">{r.title}</p>
                  <span className="shrink-0 rounded-full border border-current px-2.5 py-1 text-[11px] tracking-[0.10em] uppercase">{tc(`status.${r.status}`)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">{new Intl.DateTimeFormat(loc, { dateStyle: "medium" }).format(new Date(r.created_at))}{Object.entries(r.details).filter(([k]) => k !== "note").map(([, v]) => ` · ${v}`).join("")}</p>
                {r.reply && <p className="mt-3 border-l border-gold pl-3 text-sm leading-relaxed">{r.reply}</p>}
                {(r.status === "found" || r.status === "offered") && <p className="mt-2 text-xs text-gold">{t("priority")}</p>}
                {r.status === "open" && <button type="button" onClick={() => void remove(r.id)} className="mt-3 text-[11px] tracking-[0.14em] text-muted uppercase hover:text-ink">{tc("withdraw")}</button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

type Bought = { id: string; slug: string | null; title: string; image: string | null; venus: string[] | null; date: string };
const EL: Element[] = ["fire", "earth", "air", "water"];
const EL_COLOUR: Record<Element, string> = { fire: "#B4442F", earth: "#7C6A46", air: "#8FA6B8", water: "#3F5E7A" };

/** What the member has bought (paid orders), with the Venus signs of each piece: the base of the club and the certificates. */
export function useBought() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Bought[] | null>(null);
  useEffect(() => {
    if (!user) return setRows(null);
    void supabaseBrowser().from("orders").select("created_at, status, order_items(id, slug, title, image, product_id)").eq("user_id", user.id).in("status", ["paid", "shipped", "delivered"]).order("created_at", { ascending: false }).then(async ({ data }) => {
      const items = (data ?? []).flatMap((o) => ((o as { order_items?: { id: string; slug: string | null; title: string; image: string | null; product_id: string | null }[] }).order_items ?? []).map((i) => ({ ...i, date: (o as { created_at: string }).created_at })));
      const ids = [...new Set(items.map((i) => i.product_id).filter(Boolean))] as string[];
      const { data: prods } = ids.length ? await supabaseBrowser().from("products").select("id, venus").in("id", ids) : { data: [] };
      const venus = new Map((prods ?? []).map((p) => [(p as { id: string }).id, (p as { venus: string[] | null }).venus]));
      setRows(items.map((i) => ({ id: i.id, slug: i.slug, title: i.title, image: i.image, date: i.date, venus: i.product_id ? (venus.get(i.product_id) ?? null) : null })));
    });
  }, [user]);
  return rows;
}

/** The club of the four elements: every piece bought feeds its elements; touching all four opens the highest circle. */
export function ElementClub({ gifts: promise }: { /** Admin › Venus Lab › Look, bag and club. */ gifts?: ClubGiftsCfg }) {
  const t = useTranslations("Lab.club"), gifts = useClubGifts();
  const { user } = useAuth();
  const bought = useBought();
  const club = useMemo(() => clubOf((bought ?? []).map((b) => (b.venus ?? []).filter((s): s is Sign => (SIGNS as readonly string[]).includes(s))).filter((s) => s.length)), [bought]);
  const max = Math.max(1, ...EL.map((e) => club.score[e]));
  const next = CLUB_TIERS[club.tier + 1];
  if (!user) return <p className="text-sm text-muted">{t("signIn")} <Link href="/login?next=/account/club" className="border-b border-current text-gold">{t("login")}</Link></p>;
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[28px] bg-[#170b16] p-7 text-[#F3ECE0] md:p-10">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_100%_at_90%_0%,#5b1f47,transparent_60%)]" />
        <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <svg viewBox="0 0 200 200" className="mx-auto h-48 w-48">
            {EL.map((e, i) => {
              const a = (i * 90 - 90) * (Math.PI / 180);
              const r = 22 + (club.score[e] / max) * 62;
              return <g key={e}><line x1="100" y1="100" x2={100 + 86 * Math.cos(a)} y2={100 + 86 * Math.sin(a)} stroke="#fff" strokeOpacity=".15" /><circle cx={100 + r * Math.cos(a)} cy={100 + r * Math.sin(a)} r={10 + (club.score[e] / max) * 12} fill={EL_COLOUR[e]} fillOpacity={club.score[e] ? 0.95 : 0.25} className="transition-all duration-1000" /></g>;
            })}
            <polygon points={EL.map((e, i) => { const a = (i * 90 - 90) * (Math.PI / 180); const r = 22 + (club.score[e] / max) * 62; return `${100 + r * Math.cos(a)},${100 + r * Math.sin(a)}`; }).join(" ")} fill="#C6A15B" fillOpacity=".18" stroke="#C6A15B" />
            <circle cx="100" cy="100" r="88" fill="none" stroke="#C6A15B" strokeOpacity=".4" strokeDasharray="2 6" />
          </svg>
          <div>
            <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("kicker")}</p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-[0.98]">{t(`tier.${club.tier}.name`)}</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{t(`tier.${club.tier}.perk`)}</p>
            <p className="mt-4 text-xs tracking-[0.16em] text-white/55 uppercase">{t("pieces", { n: club.pieces })} · {t("touched", { n: club.touched })}{next ? ` · ${t("next", { n: next - club.pieces })}` : ""}</p>
            {club.balanced && <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#C6A15B] px-4 py-1.5 text-[11px] tracking-[0.16em] text-[#C6A15B] uppercase"><Icon name="star" className="h-3.5 w-3.5" /> {t("balanced")}</p>}
          </div>
        </div>
      </section>
      <ClubGifts gifts={gifts} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {EL.map((e) => (
          <li key={e} className="rounded-3xl border border-hairline p-5">
            <p className="flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase" style={{ color: EL_COLOUR[e] }}><Icon name={e} className="h-4 w-4" /> {t(`el.${e}`)}</p>
            <p className="mt-2 font-display text-4xl leading-none">{Math.round(club.score[e] * 10) / 10}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">{t(`elText.${e}`)}</p>
            <Link href={`/shop?el=${e}`} className="mt-3 inline-flex items-center gap-2 border-b border-current text-[11px] tracking-[0.16em] uppercase hover:text-gold">{t("feed")} <Icon name="arrow" className="h-3 w-3" /></Link>
          </li>
        ))}
      </ul>
      <ol className="grid gap-3 md:grid-cols-5">
        {CLUB_TIERS.map((min, i) => (
          <li key={min} className={cn("rounded-3xl border p-4", i === club.tier ? "border-gold bg-gold/5" : i < club.tier ? "border-hairline opacity-60" : "border-hairline")}>
            <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("from", { n: min })}</p>
            <p className="mt-1 font-display text-xl leading-tight">{t(`tier.${i}.name`)}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t(`tier.${i}.perk`)}</p>
            {gifts && promise && i > 0 && !gifts.some((g) => g.tier === i) && (promise.percent[i - 1]! > 0 || promise.points[i - 1]! > 0) && <p className="mt-3 flex items-start gap-2 text-[14px] leading-snug text-gold"><Icon name="gift" className="mt-0.5 h-4 w-4 shrink-0" />{t(promise.percent[i - 1]! > 0 && promise.points[i - 1]! > 0 ? "gifts.coming" : promise.percent[i - 1]! > 0 ? "gifts.comingP" : "gifts.comingN", { p: promise.percent[i - 1]!, n: promise.points[i - 1]! })}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The member's certificates: one card for each piece bought. */
export function MyCertificates({ empty, open }: { empty: string; open: string }) {
  const rows = useBought(), names = usePieceNames(!!rows?.length);
  const loc = useLocale();
  const bought = rows && names ? rows.map((b) => ({ ...b, title: (b.slug && names[b.slug]?.[0]) || b.title })) : rows;
  if (bought === null) return <p className="text-sm text-muted">…</p>;
  if (!bought.length) return <EmptyBox icon="shield" title={empty} />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {bought.map((b) => (
        <li key={b.id}>
          <Link href={`/certificate/${b.id}`} className="group block overflow-hidden rounded-3xl border border-hairline transition hover:-translate-y-1 hover:border-gold">
            <div className="relative aspect-[4/5] bg-[#0C0B0D]">{b.image && <Image src={b.image} alt={b.title} fill sizes="320px" className="object-cover transition duration-700 group-hover:scale-105" />}<span className="absolute top-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[11px] tracking-[0.11em] text-[#C6A15B] uppercase backdrop-blur">1 of 1</span></div>
            <div className="p-4">
              <p className="font-display text-xl leading-tight">{b.title}</p>
              <p className="mt-1 flex items-center justify-between text-xs text-muted"><span>{new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(new Date(b.date))}</span><span className="text-gold">{open} →</span></p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** EU women's sizes by bust / waist / hips (cm, the middle of each size). */
const EU: { letter: string; eu: string; bust: number; waist: number; hips: number }[] = [
  { letter: "XS", eu: "34", bust: 80, waist: 63, hips: 88 }, { letter: "S", eu: "36", bust: 84, waist: 67, hips: 92 }, { letter: "M", eu: "38", bust: 88, waist: 71, hips: 96 }, { letter: "M", eu: "40", bust: 92, waist: 75, hips: 100 },
  { letter: "L", eu: "42", bust: 97, waist: 80, hips: 105 }, { letter: "XL", eu: "44", bust: 102, waist: 85, hips: 110 }, { letter: "XL", eu: "46", bust: 108, waist: 91, hips: 116 }, { letter: "XXL", eu: "48", bust: 114, waist: 97, hips: 122 },
];
function sizeOf(m: Measures): { letter: string; eu: string } | null {
  const have = (["bust", "waist", "hips"] as const).filter((k) => m[k]);
  if (!have.length) return null;
  // The size whose middle is closest; the largest of the three lines wins (a garment must close).
  const near = (k: "bust" | "waist" | "hips") => { const v = m[k] ?? 0; let best = 0; EU.forEach((row, j) => { if (Math.abs(row[k] - v) < Math.abs(EU[best]![k] - v)) best = j; }); return best; };
  const idx = Math.max(...have.map(near));
  return { letter: EU[idx]!.letter, eu: EU[idx]!.eu };
}

/** Account › Profile: my personal size guide — every measure, saved with the profile, the size it gives, back to empty. */
export function MyMeasures({ labels }: { labels: { title: string; lead: string; size: string; shop: string; reset: string; saved: string; m: Record<string, string> } }) {
  const t = useTranslations("Lab.measures");
  const { m, save } = useMeasures();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  const size = sizeOf(m);
  return (
    <section className="border border-hairline p-6 md:p-8">
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{labels.title}</p>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{labels.lead}</p>
      <form className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); save({ ...m, ...Object.fromEntries(Object.entries(draft).filter(([, v]) => v.trim()).map(([k, v]) => [k, Number(v.replace(",", "."))])) }); setOk(true); setTimeout(() => setOk(false), 2500); }}>
        {MEASURE_KEYS.map((k) => (
          <label key={k} className="text-[11px] tracking-[0.13em] text-muted uppercase">{labels.m[k] ?? k}
            <input inputMode="decimal" defaultValue={m[k] ?? ""} key={`${k}${m[k] ?? ""}`} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} placeholder="cm" className={cn(input, "mt-1")} />
          </label>
        ))}
        <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-4">
          <button type="submit" className={btn}>{t("save")}</button>
          <button type="button" className={ghost} onClick={() => { save({}); setDraft({}); }}>{labels.reset}</button>
          {ok && <span role="status" className="text-sm text-gold">✓ {labels.saved}</span>}
        </div>
        <p className="col-span-2 text-xs leading-relaxed text-muted sm:col-span-4">{t("privacy")}</p>
      </form>
      {size && (
        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-hairline pt-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink font-display text-2xl text-bg">{size.letter}</span>
          <span><span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{labels.size}</span><span className="block font-display text-2xl">{size.letter} · EU {size.eu}</span></span>
          <Link href={`/shop?size=${encodeURIComponent(size.letter)}`} className={cn(ghost, "ml-auto")}>{labels.shop} →</Link>
        </div>
      )}
    </section>
  );
}
