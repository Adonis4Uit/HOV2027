"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { Gated } from "../Gate";

export type MoonEvent = { at: string; kind: "new" | "full"; sign: string };
const N = 6;

/** New and full moon rituals for the wardrobe: a checklist per lunation and a reminder on the day. */
export function Rituals({ events: all, signs }: { events: MoonEvent[]; signs: Record<string, string> }) {
  // A page kept on the phone may be weeks old: moons already gone leave the list.
  const [events, setEvents] = useState(all);
  useEffect(() => { const l = all.filter((e) => Date.parse(e.at) > Date.now() - 2 * 86_400_000); if (l.length && l.length !== all.length) setEvents(l); }, [all]);
  const t = useTranslations("Extras.rituals");
  const locale = useLocale();
  const on = useFeature("rituals");
  const { user } = useAuth();
  const [pick, setPick] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [remind, setRemind] = useState<boolean | null>(null);
  const e = events[pick];
  const key = e ? `hov.ritual.${e.at.slice(0, 10)}` : "";
  useEffect(() => {
    if (!key) return;
    try { setDone(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { setDone([]); }
  }, [key]);
  useEffect(() => {
    if (!user) return;
    supabaseBrowser().from("profiles").select("ritual_reminders").eq("id", user.id).single().then(({ data }) => setRemind(!!data?.ritual_reminders));
  }, [user]);
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!e) return null;
  const toggle = (i: number) => {
    const n = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(n);
    try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* storage blocked */ }
    if (n.length === N) track("rituals");
  };
  const when = new Date(e.at);
  const days = Math.ceil((when.getTime() - Date.now()) / 86_400_000);
  return (
    <Gated kind="rituals">
      <div className="space-y-6">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {events.map((x, i) => (
            <button key={x.at} type="button" onClick={() => setPick(i)} className={cn("shrink-0 rounded-2xl border px-4 py-3 text-left transition-colors", i === pick ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/12" : "border-white/12")}>
              <MoonGlyph angle={x.kind === "new" ? 0 : 180} className="block h-7 w-7" />
              <span className="mt-1 block text-[11px] tracking-[0.14em] uppercase">{t(x.kind)}</span>
              <span className="block text-xs opacity-70">{new Date(x.at).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "Europe/Warsaw" })}</span>
            </button>
          ))}
        </div>
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(120%_90%_at_80%_0%,rgb(var(--app-tint)/.5),transparent_60%)] p-6">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t(e.kind)} · {signs[e.sign] ?? e.sign}</p>
          <p className="mt-2 font-display text-3xl leading-tight">{t(`${e.kind}Title`)}</p>
          <p className="mt-2 text-sm opacity-75">{when.toLocaleString(locale, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" })}{days > 0 ? ` · ${t("inDays", { n: days })}` : days === 0 ? ` · ${t("today")}` : ""}</p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">{t(`${e.kind}Lead`)}</p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)] transition-[width] duration-700" style={{ width: `${(done.length / N) * 100}%` }} /></div>
          <ul className="mt-5 space-y-2">
            {Array.from({ length: N }, (_, i) => (
              <li key={i}>
                <button type="button" onClick={() => toggle(i)} className={cn("flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm leading-snug transition-colors", done.includes(i) ? "border-[color:var(--app-gold)]/60 bg-[color:var(--app-gold)]/10" : "border-white/10 hover:border-white/25")}>
                  <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", done.includes(i) ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/30")}>{done.includes(i) ? "✓" : ""}</span>
                  <span className={done.includes(i) ? "opacity-70 line-through decoration-[color:var(--app-gold)]/60" : ""}>{t(`${e.kind}Items.${i}`)}</span>
                </button>
              </li>
            ))}
          </ul>
          {done.length === N && <p className="mt-4 text-center font-display text-xl text-[color:var(--app-glow)]">{t("complete")}</p>}
        </section>
        {user && remind !== null && (
          <button
            type="button"
            onClick={async () => { const v = !remind; setRemind(v); await supabaseBrowser().from("profiles").update({ ritual_reminders: v }).eq("id", user.id); }}
            className={cn("flex min-h-12 w-full items-center justify-center rounded-2xl border px-4 py-2 text-center text-[11px] leading-snug tracking-[0.14em] uppercase", remind ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/20")}
          >
            {remind ? t("remindOn") : t("remind")}
          </button>
        )}
      </div>
    </Gated>
  );
}
