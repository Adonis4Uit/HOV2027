"use client";
/** C29 the Monday letter (only after her yes) and C33 the pause: she hides the profile, the notices and the letters for 1, 3 or 6 months; nothing is deleted. */
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Mine = { monday_letter?: boolean; paused_until?: string | null };
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
/** What the profile says now; read once for the whole page. */
let kept: { for: string; v: Mine } | null = null;
const ears = new Set<() => void>();
const tell = (id: string, v: Mine) => { kept = { for: id, v }; ears.forEach((f) => f()); };
export function useMine(on = true) {
  const { user } = useAuth(), id = user?.id ?? null, [, turn] = useState(0);
  useEffect(() => { const f = () => turn((x) => x + 1); ears.add(f); return () => { ears.delete(f); }; }, []);
  useEffect(() => {
    if (!id || !on || kept?.for === id) return;
    void supabaseBrowser().from("profiles").select("monday_letter, paused_until" as "id").eq("id", id).maybeSingle().then(({ data, error }) => { if (!error) tell(id, (data as unknown as Mine | null) ?? {}); });
  }, [id, on]);
  const v = kept && kept.for === id ? kept.v : null, until = v?.paused_until && v.paused_until > today() ? v.paused_until : null;
  return { id, v, until };
}

export function MondayChoice({ className }: { className?: string }) {
  const on = useFeature("mondayLetter"), { id, v } = useMine(on), t = useTranslations("MondayLetter"), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  if (!on || !id || !v) return null;
  const set = async (yes: boolean) => {
    setBusy(true); setBad(false); tell(id, { ...v, monday_letter: yes }); track(yes ? "monday.on" : "monday.off");
    const { error } = await supabaseBrowser().from("profiles").update({ monday_letter: yes } as never).eq("id", id);
    if (error) { tell(id, v); setBad(true); } setBusy(false);
  };
  return (
    <label id="monday" className={cn("flex scroll-mt-32 cursor-pointer items-start gap-3 text-sm", className)}>
      <input type="checkbox" checked={!!v.monday_letter} disabled={busy} onChange={(e) => void set(e.target.checked)} className="mt-1" />
      <span>{t("settings")}<span className="mt-1 block text-xs leading-relaxed text-muted">{t("settingsHint")}</span>{bad && <span role="alert" className="mt-1 block text-xs">{t("bad")}</span>}</span>
    </label>
  );
}

const PILL = "inline-flex min-h-12 items-center justify-center rounded-full border px-6 text-[16px] transition-colors disabled:opacity-50";
export function PauseMe() {
  const on = useFeature("pauseMe"), { id, v, until } = useMine(on), t = useTranslations("PauseMe"), f = useFormatter(), [n, setN] = useState<1 | 3 | 6>(1), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  if (!on || !id) return null;
  if (!v) return <div className="h-40 animate-pulse rounded-2xl bg-current/[0.05]" aria-busy />;
  const go = async (m: 0 | 1 | 3 | 6) => {
    setBusy(true); setBad(false); track(m ? "pause.on" : "pause.off");
    const { data, error } = await (supabaseBrowser().rpc("pause_me" as never, { p_months: m } as never) as unknown as Promise<{ data: string | null; error: unknown }>);
    if (error) setBad(true); else tell(id, { ...v, paused_until: data });
    setBusy(false);
  };
  const day = (iso: string) => f.dateTime(new Date(`${iso}T12:00:00`), { day: "numeric", month: "long", year: "numeric" });
  const soon = (() => { const d = new Date(`${today()}T12:00:00`); d.setMonth(d.getMonth() + n); return d.toLocaleDateString("sv-SE"); })();
  if (until) return (
    <div>
      <p className="font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight" role="status">{t("onT", { day: day(until) })}</p>
      <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed opacity-80">{t("onX")}</p>
      <button type="button" disabled={busy} onClick={() => void go(0)} className={cn(PILL, "mt-5 border-transparent bg-[#C9A46A] text-[#17120F]")}>{t("end")}</button>
      {bad && <p role="alert" className="mt-3 text-[15.5px]">{t("bad")}</p>}
    </div>
  );
  return (
    <div>
      <p className="max-w-2xl text-[16.5px] leading-relaxed opacity-85">{t("lead")}</p>
      <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {(["stops", "stays"] as const).map((k) => (
          <div key={k}><p className="font-display text-xl">{t(k)}</p><ul className="mt-2 space-y-2 text-[16px] leading-snug">{(["a", "b", "c"] as const).map((i) => <li key={i} className="flex gap-2.5"><Icon name={k === "stops" ? "close" : "check"} className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{t(`${k}List.${i}`)}</li>)}</ul></div>
        ))}
      </div>
      <div role="radiogroup" aria-label={t("howLong")} className="mt-7 flex flex-wrap gap-2.5">
        {([1, 3, 6] as const).map((x) => <button key={x} type="button" role="radio" aria-checked={n === x} onClick={() => setN(x)} className={cn(PILL, n === x ? "border-gold bg-gold/15" : "border-current/20 hover:border-gold")}>{t("months", { n: x })}</button>)}
      </div>
      <button type="button" disabled={busy} onClick={() => void go(n)} className={cn(PILL, "mt-5 w-full border-transparent bg-[#C9A46A] text-center text-[#17120F] sm:w-auto")}>{t("start", { day: day(soon) })}</button>
      {bad && <p role="alert" className="mt-3 text-[15.5px]">{t("bad")}</p>}
    </div>
  );
}

/** One line at the top of the account while the pause lasts. */
export function PauseNote({ href, className }: { href: string; className?: string }) {
  const on = useFeature("pauseMe"), { until } = useMine(on), t = useTranslations("PauseMe"), f = useFormatter();
  if (!on || !until) return null;
  return <a href={href} className={cn("flex min-h-12 items-center gap-3 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-[16px] leading-snug", className)}><Icon name="moon" className="h-5 w-5 shrink-0 text-gold" />{t("note", { day: f.dateTime(new Date(`${until}T12:00:00`), { day: "numeric", month: "long" }) })}</a>;
}
