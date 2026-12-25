"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { saveAstroProfile, saveChart } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";
import { rememberBirth, useBirth } from "./useBirth";

export type Person = { date: string; time: string; city: CityOption | null; name: string };
type Saved = { id: string; label: string; birth_date: string; birth_time: string | null; birth_city_id: number | null; birth_city_name: string | null; venus_sign: string | null };
const EMPTY: Person = { date: "", time: "", city: null, name: "" };

async function cityOf(id: number | null, name: string | null): Promise<CityOption | null> {
  if (!id) return null;
  try {
    const r = await fetch(`/api/cities?id=${id}`);
    const c = ((await r.json()).cities?.[0] ?? null) as CityOption | null;
    return c;
  } catch {
    const [n, country = ""] = (name ?? "").split(", ");
    return { id, name: n ?? "", country, region: "", timeZone: "UTC" };
  }
}

type Pending = { date: string; time?: string; cityId: number | null };
export type Subject = { pid: string | null; name: string };

/** Reads who a page was opened for: ?s=1 / ?pid= (a saved Venus Passport), ?me=1 (yourself). */
function readLink(): { other: boolean; me: boolean; subject: Subject | null; fromLink: boolean } {
  if (typeof window === "undefined") return { other: false, me: false, subject: null, fromLink: false };
  const q = new URLSearchParams(location.search);
  const pid = /^[0-9a-f-]{36}$/i.test(q.get("pid") ?? "") ? q.get("pid")! : null;
  const other = q.get("s") === "1" || !!pid || q.get("for") === "other";
  const name = (q.get("n") ?? "").slice(0, 60);
  return { other, me: q.get("me") === "1", subject: other && (pid || name) ? { pid, name } : null, fromLink: /^\d{4}-\d{2}-\d{2}$/.test(q.get("d") ?? "") };
}

/**
 * Who a calculation is for. Signed in: "me" reads the astral profile and updates it only after a tap
 * when the data differ from it; "someone else" (a partner, a friend, a passport opened from the account)
 * never touches the profile and can keep the person among the Venus Passports.
 * Guests: the last data typed stays in this browser.
 */
export function useForWhom(fill: (p: Person) => void) {
  const { user, profile, refresh, loading } = useAuth();
  const birth = useBirth();
  const [mode, setModeState] = useState<"me" | "other">("me");
  const [people, setPeople] = useState<Saved[]>([]);
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error" | "kept" | "ask" | "undone">("");
  const [error, setError] = useState<"" | "limit" | "auth" | "city" | "save" | "label">("");
  const [last, setLast] = useState<Person | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [askData, setAskData] = useState<Pending | null>(null);
  const fillRef = useRef(fill);
  fillRef.current = fill;
  // Opened from a link that says "for someone": that person stays the subject, the profile is never touched.
  const linkRef = useRef<ReturnType<typeof readLink> | null>(null);
  useEffect(() => {
    const l = readLink();
    linkRef.current = l;
    if (l.other) {
      setModeState("other");
      if (l.subject) setSubject(l.subject);
      if (l.subject?.pid) setStatus("kept");
    }
  }, []);

  useEffect(() => {
    if (!user || mode !== "other") return;
    supabaseBrowser().from("saved_charts").select("id, label, birth_date, birth_time, birth_city_id, birth_city_name, venus_sign").order("created_at", { ascending: false }).limit(40).then(({ data }) => setPeople((data ?? []) as Saved[]));
  }, [user, mode, status]);

  const mine = useCallback((): Person => ({ date: birth.date, time: birth.time, city: birth.city, name: profile?.full_name ?? "" }), [birth.date, birth.time, birth.city, profile?.full_name]);

  const setMode = (m: "me" | "other") => {
    // A tap on "For me" / "Someone else" is an explicit choice: the link no longer decides.
    if (linkRef.current) linkRef.current = { ...linkRef.current, other: false, fromLink: false, me: m === "me" };
    setModeState(m);
    setStatus("");
    setError("");
    setLast(null);
    setSubject(null);
    setAskData(null);
    fillRef.current(m === "me" ? mine() : EMPTY);
  };
  const reset = () => {
    setStatus("");
    setError("");
    setLast(null);
    setSubject(null);
    setAskData(null);
    fillRef.current(EMPTY);
  };
  const pick = async (s: Saved) => {
    setSubject({ pid: s.id, name: s.label });
    setStatus("kept");
    fillRef.current({ date: s.birth_date, time: s.birth_time?.slice(0, 5) ?? "", city: await cityOf(s.birth_city_id, s.birth_city_name), name: s.label });
  };

  /** Call after a successful calculation. `dateOnly` for tools that only use the date (matrix, numbers). */
  // A calculation that runs on arrival waits until we know who is signed in.
  const pending = useRef<[Person, { dateOnly?: boolean; auto?: boolean; direct?: boolean }] | null>(null);
  useEffect(() => {
    if (loading || !pending.current) return;
    const [p, o] = pending.current;
    pending.current = null;
    void after(p, o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);
  // The profile before the last change: "Undo" puts it back.
  const [prev, setPrev] = useState<Pending | null>(null);
  const saveMine = async (d: Pending, before?: Pending | null) => {
    setStatus("saving");
    let r: { ok: boolean; error?: string } = { ok: false, error: "save" };
    try {
      const res = await fetch("/api/me/astro", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: d.date, time: d.time || undefined, cityId: d.cityId }) });
      r = await res.json();
    } catch {
      // The route is not there (an older deploy): the server action still works.
      try {
        r = await saveAstroProfile({ date: d.date, time: d.time || undefined, cityId: d.cityId });
      } catch { /* stays an error */ }
    }
    setAskData(null);
    if (r.ok) {
      if (before !== undefined) setPrev(before);
      await refresh();
      setStatus("saved");
    } else {
      setError((["auth", "city"] as const).find((x) => x === r.error) ?? "save");
      setStatus("error");
    }
  };
  const current = (): Pending | null => (profile?.birth_date ? { date: profile.birth_date, time: profile.birth_time?.slice(0, 5) || undefined, cityId: profile.birth_city_id ?? null } : null);
  const after = async (p: Person, opts: { dateOnly?: boolean; auto?: boolean; direct?: boolean } = {}) => {
    if (loading) {
      pending.current = [p, opts];
      return;
    }
    const dateOnly = !!opts.dateOnly;
    setLast(p);
    if (!user) return rememberBirth({ date: p.date, time: p.time || undefined, city: p.city ?? undefined });
    // Someone else (also any page opened from a passport): the astral profile is left alone.
    if (mode !== "me" || linkRef.current?.other) return;
    const keepTime = dateOnly ? birth.time : p.time;
    const keepCity = dateOnly ? birth.city : p.city;
    const same = profile?.birth_date === p.date && (profile?.birth_time?.slice(0, 5) ?? "") === (keepTime || "") && (profile?.birth_city_id ?? null) === (keepCity?.id ?? null);
    if (same) return;
    const data: Pending = { date: p.date, time: keepTime || undefined, cityId: keepCity?.id ?? null };
    // No profile yet: the first calculation becomes the profile.
    if (!profile?.birth_date) return saveMine(data, null);
    // Opened from a link with other data: it is someone else, quietly.
    if (opts.auto || (linkRef.current?.fromLink && !linkRef.current.me)) return setModeState("other");
    // "Create my Venus Passport" pressed on "For me": it is yours, saved at once (with Undo next to the result).
    if (opts.direct) return saveMine(data, current());
    // Different from the saved profile: ask before changing it (another person's date never overwrites yours).
    setAskData(data);
    setStatus("ask");
  };
  /** "Yes, update my profile" after the question. */
  const confirmMine = () => askData && saveMine(askData, current());
  /** Puts back the profile as it was before the last update. */
  const undo = async () => {
    if (!prev) return;
    const back = prev;
    await saveMine(back, null);
    setPrev(null);
    setStatus("undone");
    // The result on screen stays: it can still be kept as someone else's passport.
    setModeState("other");
  };
  /** "No, it is someone else": the result stays, the profile is untouched, the passport can be kept. */
  const notMine = () => {
    setAskData(null);
    setStatus("");
    setModeState("other");
  };
  const keep = async (label: string) => {
    if (!last) return;
    const name = label.trim().slice(0, 60);
    if (!name) {
      setError("label");
      return setStatus("error");
    }
    setStatus("saving");
    setError("");
    const r = await saveChart({ label: name, relation: "other", date: last.date, time: last.time || undefined, cityId: last.city?.id ?? null });
    if (r.ok) {
      setSubject({ pid: r.id ?? null, name });
      setStatus("kept");
    } else {
      setError((["limit", "auth", "city"] as const).find((x) => x === r.error) ?? "save");
      setStatus("error");
    }
  };
  /** The person opened is already among the saved ones (a link from Venus Passports). */
  const known = () => setStatus("kept");
  const quietOther = () => setModeState("other");
  /** Back to yourself from a passport: the URL forgets the other person. */
  const backToMe = () => {
    if (linkRef.current) linkRef.current = { ...linkRef.current, other: false, subject: null, fromLink: false };
    try {
      const u = new URL(location.href);
      ["s", "pid", "n", "for", "d", "t", "c"].forEach((k) => u.searchParams.delete(k));
      history.replaceState(null, "", u);
    } catch { /* ignore */ }
    setMode("me");
  };
  return { signedIn: !!user, hasProfile: !!profile?.birth_date, mode, setMode, reset, pick, people, after, keep, known, quietOther, status, error, last, subject, confirmMine, notMine, backToMe, prev, undo };
}

/** The bar above a form: for me / for someone else, saved people, reset, and what happened after. */
export function ForWhomBar({ fw, tone = "light", className, direct }: { fw: ReturnType<typeof useForWhom>; tone?: "light" | "dark"; className?: string; direct?: boolean }) {
  const t = useTranslations("ForWhom");
  const D = tone === "dark";
  const [label, setLabel] = useState("");
  const pill = (on: boolean) =>
    cn(
      "relative z-10 flex h-9 flex-1 items-center justify-center gap-2 rounded-full px-1.5 text-[10px] tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-500 @md:px-4 @md:tracking-[0.2em]",
      on ? (D ? "text-[#0C0B0D]" : "text-bg") : D ? "text-[#EDE6DA]/70 hover:text-[#EDE6DA]" : "text-muted hover:text-ink",
    );
  if (!fw.signedIn)
    return (
      <p className={cn("flex items-center gap-2 text-[12px]", D ? "text-[#EDE6DA]/60" : "text-muted", className)}>
        <Icon name="lock" className="h-3.5 w-3.5 text-[#C9A46A]" />
        <span>{t("guest")} <Link href="/login" className="underline decoration-[#C9A46A] underline-offset-4">{t("signIn")}</Link></span>
      </p>
    );
  return (
    <div className={cn("@container space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" className={cn("relative grid w-full grid-cols-2 rounded-full border p-1 @md:w-auto", D ? "border-[#EDE6DA]/25" : "border-hairline")}>
          <span aria-hidden className={cn("absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full transition-transform duration-500 ease-[cubic-bezier(.3,.9,.3,1.15)]", D ? "bg-[#C9A46A]" : "bg-ink", fw.mode === "other" && "translate-x-full")} />
          <button type="button" role="radio" aria-checked={fw.mode === "me"} onClick={() => fw.setMode("me")} className={pill(fw.mode === "me")}>
            <Icon name="venus" className="hidden h-3.5 w-3.5 @md:block" /> {t("me")}
          </button>
          <button type="button" role="radio" aria-checked={fw.mode === "other"} onClick={() => fw.setMode("other")} className={pill(fw.mode === "other")}>
            <Icon name="users" className="hidden h-3.5 w-3.5 @md:block" /> {t("other")}
          </button>
        </div>
        <button type="button" onClick={fw.reset} className={cn("inline-flex items-center gap-1.5 text-[10px] tracking-[0.2em] uppercase transition-colors", D ? "text-[#EDE6DA]/55 hover:text-[#C9A46A]" : "text-muted hover:text-ink")}>
          ↺ {t("reset")}
        </button>
      </div>
      <p className={cn("text-[12px] leading-relaxed", D ? "text-[#EDE6DA]/55" : "text-muted")}>
        {fw.mode === "me" ? (fw.hasProfile ? t(direct ? "meHintCalc" : "meHint") : t("meFirst")) : t("otherHint")}
        {fw.mode === "me" && (
          <>
            {" "}
            <Link href="/account/profile" className="text-[#C9A46A] underline-offset-4 hover:underline">{t("open")} →</Link>
          </>
        )}
      </p>
      {fw.mode === "other" && fw.people.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" data-hscroll>
          {fw.people.map((p) => (
            <button key={p.id} type="button" onClick={() => fw.pick(p)} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] transition-all hover:-translate-y-0.5", D ? "border-[#EDE6DA]/25 text-[#EDE6DA] hover:border-[#C9A46A]" : "border-hairline hover:border-gold")}>
              {p.label}
            </button>
          ))}
        </div>
      )}
      {fw.mode === "other" && fw.subject && (
        <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border px-4 py-2.5 text-[12px]", D ? "border-[#C9A46A]/40 bg-[#C9A46A]/[0.08] text-[#EDE6DA]" : "border-gold/50 bg-gold/[0.07]")}>
          <Icon name="users" className="h-4 w-4 shrink-0 text-[#C9A46A]" />
          <span className="min-w-0 flex-1">{t("forSubject", { name: fw.subject.name || t("someone") })}</span>
          {fw.subject.pid && <Link href="/account/passports" className="shrink-0 text-[#C9A46A] underline-offset-4 hover:underline">{t("allPassports")}</Link>}
          <button type="button" onClick={fw.backToMe} className={cn("shrink-0 text-[10px] tracking-[0.2em] uppercase", D ? "text-[#EDE6DA]/60 hover:text-[#C9A46A]" : "text-muted hover:text-ink")}>{t("backToMe")}</button>
        </p>
      )}
      {fw.status === "ask" && (
        <div role="alertdialog" className={cn("animate-[hov-pop_.45s_ease-out] rounded-2xl border p-4", D ? "border-[#C9A46A]/50 bg-[#C9A46A]/[0.08] text-[#EDE6DA]" : "border-gold bg-gold/[0.07]")}>
          <p className="text-[13px] leading-relaxed">{t("askText")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void fw.confirmMine()} className={cn("inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-center text-[10px] leading-snug tracking-[0.16em] uppercase", D ? "bg-[#C9A46A] text-[#0C0B0D]" : "bg-ink text-bg")}>{t("askYes")}</button>
            <button type="button" onClick={fw.notMine} className={cn("inline-flex min-h-10 items-center justify-center rounded-full border px-4 py-2 text-center text-[10px] leading-snug tracking-[0.16em] uppercase", D ? "border-[#EDE6DA]/30" : "border-hairline")}>{t("askNo")}</button>
          </div>
        </div>
      )}
      {fw.status === "saving" && <p className="text-[12px] text-[#C9A46A]">…</p>}
      {fw.status === "saved" && (
        <p role="status" className="flex animate-[hov-pop_.45s_ease-out] items-center gap-2 text-[12px] text-[#C9A46A]">
          <Icon name="check" className="h-4 w-4" /> {t("saved")}
        </p>
      )}
      {fw.status === "error" && <p className="text-[12px] text-red-500">{fw.error ? t(`err.${fw.error}`) : t("error")}</p>}
      {fw.mode === "other" && fw.last && fw.status !== "kept" && (
        <form
          className={cn("flex animate-[hov-pop_.45s_ease-out] items-end gap-3 border-t pt-3", D ? "border-[#EDE6DA]/15" : "border-hairline")}
          onSubmit={(e) => {
            e.preventDefault();
            void fw.keep(label || fw.last?.name || "");
          }}
        >
          <label className="flex-1">
            <span className={cn("block text-[10px] tracking-[0.2em] uppercase", D ? "text-[#EDE6DA]/55" : "text-muted")}>{t("keepLabel")}</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={fw.last.name || t("keepPh")} maxLength={60} className={cn("h-10 w-full border-b bg-transparent text-sm focus:outline-none", D ? "border-[#EDE6DA]/30 text-[#EDE6DA] focus:border-[#C9A46A]" : "border-hairline focus:border-gold")} />
          </label>
          <button type="submit" className={cn("h-10 shrink-0 rounded-full px-4 text-[10px] tracking-[0.2em] uppercase", D ? "bg-[#C9A46A] text-[#0C0B0D]" : "bg-ink text-bg")}>{t("keep")}</button>
        </form>
      )}
      {fw.status === "kept" && (
        <p role="status" className="flex animate-[hov-pop_.45s_ease-out] items-center gap-2 text-[12px] text-[#C9A46A]">
          <Icon name="check" className="h-4 w-4" /> {t("kept")} <Link href="/account/profile" className="underline underline-offset-4">{t("open")}</Link>
        </p>
      )}
    </div>
  );
}

/** Under a result calculated for someone else: keep their Venus Passport in one tap. */
export function KeepPassport({ fw, className }: { fw: ReturnType<typeof useForWhom>; className?: string }) {
  const t = useTranslations("ForWhom");
  const [label, setLabel] = useState("");
  if (!fw.signedIn || !fw.last) return null;
  // "For me": what happened to your own passport, right under the result (the bar above may be out of sight).
  if (fw.mode === "me") {
    const box = cn("animate-[hov-pop_.45s_ease-out] rounded-2xl border border-[#C9A46A]/40 bg-[#C9A46A]/[0.07] p-4 text-[13px] leading-relaxed text-[#EDE6DA]", className);
    const btn = "inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-center text-[10px] leading-snug tracking-[0.16em] uppercase";
    if (fw.status === "ask")
      return (
        <div role="alertdialog" className={box}>
          <p>{t("askText")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void fw.confirmMine()} className={cn(btn, "bg-[#C9A46A] text-[#0C0B0D]")}>{t("askYes")}</button>
            <button type="button" onClick={fw.notMine} className={cn(btn, "border border-[#EDE6DA]/30")}>{t("askNo")}</button>
          </div>
        </div>
      );
    if (fw.status === "saving") return <p className={cn("text-[12px] text-[#C9A46A]", className)}>{t("savingMine")}</p>;
    if (fw.status === "saved")
      return (
        <div role="status" className={cn(box, "flex flex-wrap items-center gap-x-4 gap-y-2")}>
          <span className="flex min-w-0 flex-1 items-center gap-2 text-[#C9A46A]">
            <Icon name="check" className="h-4 w-4 shrink-0" /> {t("mineSaved")}
          </span>
          {fw.prev && (
            <button type="button" onClick={() => void fw.undo()} className={cn(btn, "border border-[#EDE6DA]/30 hover:border-[#C9A46A]")}>↺ {t("undo")}</button>
          )}
          <Link href="/account/profile" className="text-[11px] text-[#C9A46A] underline-offset-4 hover:underline">{t("open")} →</Link>
        </div>
      );
    if (fw.status === "error") return <p role="alert" className={cn("text-[12px] text-[#E08A7A]", className)}>{fw.error ? t(`err.${fw.error}`) : t("error")}</p>;
    return null;
  }
  if (fw.mode !== "other") return null;
  if (fw.status === "kept")
    return (
      <p role="status" className={cn("flex animate-[hov-pop_.45s_ease-out] flex-wrap items-center gap-2 text-[13px] text-[#C9A46A]", className)}>
        <Icon name="check" className="h-4 w-4" /> {t("kept")}
        <Link href="/account/passports" className="underline underline-offset-4">{t("allPassports")} →</Link>
      </p>
    );
  return (
    <form
      className={cn("flex animate-[hov-pop_.45s_ease-out] flex-wrap items-end gap-3 rounded-2xl border border-[#C9A46A]/40 bg-[#C9A46A]/[0.07] p-4", className)}
      data-undone={fw.status === "undone" ? 1 : undefined}
      onSubmit={(e) => {
        e.preventDefault();
        void fw.keep(label || fw.last?.name || t("defaultLabel", { date: fw.last?.date ?? "" }));
      }}
    >
      {fw.status === "undone" && <p className="w-full text-[13px] leading-relaxed text-[#EDE6DA]/80">{t("undone")}</p>}
      <label className="min-w-[160px] flex-1">
        <span className="block text-[10px] tracking-[0.2em] text-[#C9A46A] uppercase">{t("keepPassport")}</span>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={fw.last.name || t("keepPh")} maxLength={60} className="h-10 w-full border-b border-[#EDE6DA]/30 bg-transparent text-sm text-[#EDE6DA] focus:border-[#C9A46A] focus:outline-none" />
      </label>
      <button type="submit" disabled={fw.status === "saving"} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#C9A46A] px-5 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase disabled:opacity-60">
        <Icon name="plus" className="h-3.5 w-3.5" /> {fw.status === "saving" ? "…" : t("keep")}
      </button>
      {fw.status === "error" && <p role="alert" className="w-full text-[12px] text-[#E08A7A]">{fw.error ? t(`err.${fw.error}`) : t("error")}</p>}
    </form>
  );
}
