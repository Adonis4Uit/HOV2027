"use client";
/** C30 · Continue on the computer: the computer shows a code, the phone frames it and sends the page she was reading. And the other way round. */
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { QrCode } from "@/components/lab/Certificate";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { goodStep, lastSteps, type Step } from "@/lib/trail";

const LIFE = 15 * 60_000;
const rpc = <T,>(fn: string, args: object = {}) => supabaseBrowser().rpc(fn as never, args as never) as unknown as Promise<{ data: T | null; error: unknown }>;
const GOLD = "inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#17120F] transition-colors hover:bg-[#d8b67e]";
const H = "font-display text-[clamp(1.8rem,5vw,2.7rem)] leading-tight";

export function HandOff({ code, app }: { code?: string; app?: boolean }) {
  const [phone, setPhone] = useState<boolean | null>(null), [steps, setSteps] = useState<Step[]>([]), good = code && /^[0-9a-f]{12,40}$/.test(code) ? code : null;
  useEffect(() => { setPhone(matchMedia("(pointer: coarse)").matches && window.innerWidth < 1024); setSteps(lastSteps()); }, []);
  if (phone === null) return <div className="h-96 animate-pulse rounded-3xl bg-current/[0.05]" aria-busy />;
  if (good) return <Send code={good} steps={steps} />;
  return phone ? <OnPhone steps={steps} app={app} /> : <OnComputer steps={steps} />;
}

function OnComputer({ steps }: { steps: Step[] }) {
  const t = useTranslations("HandOff"), loc = useLocale(), router = useRouter(), [code, setCode] = useState<string | null>(null), [st, setSt] = useState<"wait" | "old" | "bad">("wait"), [come, setCome] = useState<string | null>(null), [pick, setPick] = useState(0), born = useRef(0);
  const fresh = useCallback(async () => {
    setSt("wait"); setCode(null); setCome(null);
    const { data, error } = await rpc<string>("handoff_new");
    if (error || !data) { setSt("bad"); return; }
    born.current = Date.now(); setCode(data);
  }, []);
  useEffect(() => { void fresh(); }, [fresh]);
  useEffect(() => {
    if (!code || st !== "wait" || come) return;
    const id = window.setInterval(async () => {
      if (Date.now() - born.current > LIFE) { setSt("old"); return; }
      if (document.hidden) return;
      const { data } = await rpc<string>("handoff_get", { p_code: code });
      if (data && goodStep(data)) { setCome(data); track("handoff.arrived"); window.setTimeout(() => router.push(data), 1100); }
    }, 3000);
    return () => window.clearInterval(id);
  }, [code, st, come, router]);
  const origin = window.location.origin, here = steps[Math.min(pick, steps.length - 1)];
  const box = "grid aspect-square w-full max-w-[290px] place-items-center rounded-[26px] border border-gold/50 bg-white p-4 text-[#17120F] [&_svg]:h-full [&_svg]:w-full";
  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16">
        <div className={box}>
          {come ? <p className="text-center font-display text-3xl" role="status">{t("coming")}</p>
            : st === "old" ? <div className="text-center"><p className="text-[17px]">{t("old")}</p><button type="button" onClick={() => void fresh()} className="mt-3 inline-flex min-h-12 items-center text-[17px] underline underline-offset-[6px]">{t("again")}</button></div>
            : st === "bad" ? <div className="text-center"><p className="text-[17px]">{t("bad")}</p><button type="button" onClick={() => void fresh()} className="mt-3 inline-flex min-h-12 items-center text-[17px] underline underline-offset-[6px]">{t("again")}</button></div>
            : code ? <QrCode value={`${origin}/${loc}/continue?c=${code}`} size={260} /> : <span className="h-full w-full animate-pulse rounded-2xl bg-black/[0.06]" aria-busy />}
        </div>
        <div>
          <h2 className={H}>{t("toPc")}</h2>
          <ol className="mt-5 max-w-xl space-y-4 text-[17.5px] leading-relaxed">
            {(["a", "b", "c"] as const).map((k, i) => <li key={k} className="flex gap-4"><span className="font-display text-3xl leading-none text-gold" aria-hidden>{i + 1}</span><span>{t(`steps.${k}`)}</span></li>)}
          </ol>
          <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed opacity-75">{t("life")}</p>
        </div>
      </section>
      {here && (
        <section className="grid items-center gap-10 border-t border-current/15 pt-12 lg:grid-cols-[1fr_auto] lg:gap-16">
          <div className="min-w-0">
            <h2 className={H}>{t("toPhone")}</h2>
            <p className="mt-3 max-w-xl text-[17px] leading-relaxed opacity-80">{t("toPhoneX")}</p>
            <ul className="mt-5 max-w-2xl" role="radiogroup" aria-label={t("pick")}>
              {steps.slice(0, 5).map((s, i) => (
                <li key={s.h}><button type="button" role="radio" aria-checked={pick === i} onClick={() => setPick(i)} className={cn("flex min-h-13 w-full items-center gap-3 border-b border-current/15 py-2.5 text-left text-[17px] transition-colors hover:text-gold", pick === i && "text-gold")}><span className={cn("h-3 w-3 shrink-0 rounded-full border border-gold", pick === i && "bg-gold")} aria-hidden /><span className="min-w-0 break-words">{s.t}</span></button></li>
              ))}
            </ul>
          </div>
          <div className={box}><QrCode value={`${origin}/${loc}${here.h}`} size={260} /></div>
        </section>
      )}
    </div>
  );
}

function Send({ code, steps }: { code: string; steps: Step[] }) {
  const t = useTranslations("HandOff"), [busy, setBusy] = useState(""), [done, setDone] = useState(""), [bad, setBad] = useState(false);
  const go = async (h: string) => {
    setBusy(h); setBad(false); track("handoff.send");
    const { data, error } = await rpc<boolean>("handoff_send", { p_code: code, p_href: h });
    if (error || !data) setBad(true); else setDone(h); setBusy("");
  };
  if (!steps.length) return <Nothing />;
  return (
    <div className="max-w-2xl">
      <h2 className={H}>{t(done ? "sentT" : "chooseT")}</h2>
      <p className="mt-3 text-[17px] leading-relaxed opacity-80" role="status">{t(done ? "sentX" : "chooseX")}</p>
      {bad && <p role="alert" className="mt-4 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-3 text-[16px] leading-snug">{t("sendBad")}</p>}
      <ul className="mt-6">
        {steps.map((s) => (
          <li key={s.h}><button type="button" disabled={!!busy} onClick={() => void go(s.h)} className="flex min-h-16 w-full items-center justify-between gap-4 border-b border-current/15 py-3 text-left text-[18px] leading-snug transition-colors hover:text-gold disabled:opacity-60"><span className="min-w-0 break-words">{s.t}</span><span className="flex shrink-0 items-center gap-2 text-[15.5px] text-gold">{done === s.h ? <><Icon name="check" className="h-4 w-4" />{t("sent")}</> : busy === s.h ? "…" : <>{t("send")}<Icon name="arrow" className="h-4 w-4" /></>}</span></button></li>
        ))}
      </ul>
    </div>
  );
}

function OnPhone({ steps, app }: { steps: Step[]; app?: boolean }) {
  const t = useTranslations("HandOff"), loc = useLocale(), [msg, setMsg] = useState("");
  const share = async (s: Step) => {
    const url = `${window.location.origin}/${loc}${s.h}`; track("handoff.share");
    if (navigator.share) { try { await navigator.share({ title: s.t, url }); } catch { /* she closed it */ } return; }
    try { await navigator.clipboard.writeText(url); setMsg(t("copied")); } catch { setMsg(url); }
  };
  return (
    <div className="max-w-2xl space-y-12">
      <section>
        <h2 className={H}>{t("toPc")}</h2>
        <ol className="mt-5 space-y-4 text-[17px] leading-relaxed">
          {(["a", "b", "c"] as const).map((k, i) => <li key={k} className="flex gap-4"><span className="font-display text-3xl leading-none text-gold" aria-hidden>{i + 1}</span><span>{t(`phone.${k}`)}</span></li>)}
        </ol>
        <p className="mt-5 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-4 text-center text-[clamp(1.05rem,4.6vw,1.3rem)]">houseofvenus.pl/continue</p>
      </section>
      {steps.length ? (
        <section className="border-t border-current/15 pt-8">
          <h2 className={H}>{t("mine")}</h2>
          <p className="mt-3 text-[16.5px] leading-relaxed opacity-80">{t("mineX")}</p>
          <ul className="mt-4">
            {steps.map((s) => (
              <li key={s.h} className="flex min-h-16 items-center gap-3 border-b border-current/15"><Link href={s.h} className="min-w-0 flex-1 py-3 text-[17.5px] leading-snug break-words hover:text-gold">{s.t}</Link><button type="button" onClick={() => void share(s)} className="inline-flex min-h-12 shrink-0 items-center text-[15.5px] underline underline-offset-[6px]">{t("share")}</button></li>
            ))}
          </ul>
          {msg && <p role="status" className="mt-3 text-[15.5px] break-all">{msg}</p>}
        </section>
      ) : <Nothing app={app} />}
    </div>
  );
}

function Nothing({ app }: { app?: boolean }) {
  const t = useTranslations("HandOff");
  return <section className="max-w-2xl"><h2 className={H}>{t("noneT")}</h2><p className="mt-3 text-[17px] leading-relaxed opacity-80">{t("noneX")}</p><p className="mt-5"><Link href={app ? "/hovapp" : "/shop"} className={GOLD}>{t("noneGo")}</Link></p></section>;
}
