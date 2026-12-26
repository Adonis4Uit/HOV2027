"use client";
/**
 * Deep reading (Admin › HOV APP › Access › Deep readings): a long personal text written by the AI from the data of a
 * base reading, paid in Venus Point on the server (edge function `hov-deep`), saved in the profile
 * (`app_deep_readings`) and printable as PDF. DeepReading = the button + the text; DeepShelf = the saved ones (profile).
 */
import { useFeature } from "@/components/ui/SiteUi";
import { cleanReport } from "@/lib/gen-text";
import { downloadPdf } from "@/lib/pdf/download";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { ACCESS_DEFAULT } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { appSignIn } from "./Gate";
import { useAppConfig } from "./AppConfig";
import { useAppAccount } from "./useAppAccount";

export type DeepKind = "matrix" | "compat" | "tarot" | "solar" | "scan" | "tarotplus" | "matrixplus" | "number" | "numberplus" | "talk";
type Saved = { id: string; kind: DeepKind; subject: string; title: string; body: string; created_at: string };

/** Paragraphs and "## " headings of the text, rendered safely (no HTML from the AI). */
function Body({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[color:var(--app-ink)]/85">
      {cleanReport(text).split(/\n{2,}|\n(?=## )/).map((p, i) => {
        const s = p.trim();
        if (!s) return null;
        if (s.startsWith("## ")) return <h3 key={i} className="pt-3 font-display text-xl text-[color:var(--app-ink)]">{s.slice(3)}</h3>;
        return <p key={i} className="whitespace-pre-line">{s.replace(/\*\*/g, "")}</p>;
      })}
    </div>
  );
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** The reading as a real PDF (house engine, the same as the legal documents); a printable page if it fails. */
export function printDeep(title: string, body: string, kicker: string) {
  const text = cleanReport(body);
  void downloadPdf({ title, kicker: `House of Venus · ${kicker}`, subtitle: new Date().toLocaleDateString(), body: text, footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 50)}` }).catch(() => printPage(title, text, kicker));
}
function printPage(title: string, body: string, kicker: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const html = body.split(/\n{2,}|\n(?=## )/).map((p) => { const s = p.trim(); return !s ? "" : s.startsWith("## ") ? `<h2>${esc(s.slice(3))}</h2>` : `<p>${esc(s)}</p>`; }).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:16px/1.6 Georgia,serif;color:#1c1424;max-width:40rem;margin:2.5rem auto;padding:0 1.5rem}h1{font-size:2rem;line-height:1.1;margin:.2rem 0 1.5rem}h2{font-size:1.25rem;margin:1.6rem 0 .4rem}small{letter-spacing:.25em;text-transform:uppercase;color:#8A6A33;font:11px sans-serif}footer{margin-top:3rem;font:11px sans-serif;color:#8A6A33}</style></head><body><small>${esc(kicker)}</small><h1>${esc(title)}</h1>${html}<footer>House of Venus · houseofvenus.pl</footer><script>setTimeout(function(){print()},400)</script></body></html>`);
  w.document.close();
}

export function DeepReading({ kind, subject, data, className }: { kind: DeepKind; subject?: string; data: Record<string, unknown>; className?: string }) {
  const aiOn = useFeature("ai");
  const t = useTranslations("HovApp.deep");
  const locale = useLocale();
  const path = usePathname() ?? "/hovapp";
  const { access } = useAppConfig();
  const g = access.gates[`deep.${kind}`] ?? ACCESS_DEFAULT[`deep.${kind}`] ?? { mode: "credits", cost: 10, per: "use" };
  const { account, premium, vip, tester, refresh } = useAppAccount();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [code, setCode] = useState("");
  const [out, setOut] = useState<{ title: string; body: string } | null>(null);
  const free = g.mode === "free" || vip || tester || (premium && (g.mode === "premium" || g.mode === "either"));
  const go = async () => {
    setBusy(true);
    setErr("");
    setCode("");
    try {
      const { data: s } = await supabaseBrowser().auth.getSession();
      const tok = s.session?.access_token;
      const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-deep`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify({ kind, subject, lang: locale, data }) });
      const j = (await r.json().catch(() => ({ ok: false, error: "net" }))) as { ok: boolean; error?: string; title?: string; body?: string; cost?: number; credits?: number; refunded?: number };
      if (j.ok && j.body) { setOut({ title: j.title || subject || t("title"), body: j.body }); void refresh(); }
      else {
        const c = j.error === "cap" ? "off" : ["credits", "premium", "limit", "off", "ai", "closed", "auth", "join"].includes(j.error ?? "") ? j.error! : "net";
        setCode(c);
        setErr(t(`err.${c}`, { cost: j.cost ?? g.cost, n: j.credits ?? account?.credits ?? 0 }));
      }
    } catch {
      setErr(t("err.net", { cost: g.cost, n: 0 }));
    }
    setBusy(false);
  };
  const kicker = t(`kind.${kind}`);
  if (!aiOn) return null;
  return (
    <section className={cn("rounded-3xl border border-[color:var(--app-gold)]/45 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.4),rgb(var(--app-deep)/.75))] p-5 sm:p-6", className)} data-deep={kind}>
      <p className="text-[11px] tracking-[0.22em] text-[color:var(--app-gold)] uppercase">{t("kicker")} · {kicker}</p>
      {out ? (
        <>
          <h2 className="mt-2 font-display text-3xl leading-tight">{out.title}</h2>
          <div className="mt-4"><Body text={out.body} /></div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => printDeep(out.title, out.body, kicker)} className="min-h-11 rounded-full border border-white/20 px-5 text-[11px] tracking-[0.16em] uppercase">{t("pdf")}</button>
            <Link href="/hovapp/me#deep" className="inline-flex min-h-11 items-center rounded-full px-4 text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/70 uppercase">{t("saved")}</Link>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 font-display text-2xl leading-tight">{t("title")}</p>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t(`lead.${kind}`)}</p>
          <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
            {!account ? (
              <Link href={appSignIn(path, "register")} className="flex min-h-12 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-5 text-[11px] tracking-[0.14em] text-[#1A0410] uppercase">{t("join")}</Link>
            ) : (
              <button type="button" disabled={busy || (g.mode === "premium" && !free)} onClick={() => void go()} className="flex min-h-12 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-5 text-[11px] tracking-[0.14em] text-[#1A0410] uppercase disabled:opacity-50">
                {busy ? t("writing") : free ? t("goFree") : t("go", { cost: g.cost })}
              </button>
            )}
            {account && !free && g.mode !== "credits" && <Link href="/hovapp/me#premium" className="flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-5 text-[11px] tracking-[0.14em] uppercase">{t("premium")}</Link>}
          </div>
          {busy && <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/3 animate-[hov-deep_1.6s_ease-in-out_infinite] rounded-full bg-[color:var(--app-gold)]" /></div>}
          {busy && <p className="mt-2 text-xs text-[color:var(--app-ink)]/60">{t("wait")}</p>}
          {account && !free && <p className="mt-3 text-[11px] text-[color:var(--app-ink)]/50">{t("balance", { n: account.credits })}</p>}
        </>
      )}
      {err && <p className="mt-3 text-sm text-[color:var(--app-glow)]" aria-live="polite">{err} {(code === "credits" || code === "premium") && <Link href="/hovapp/me#premium" className="underline">{t("get")}</Link>}</p>}
    </section>
  );
}

/** The member's saved deep readings (profile page, #deep). */
export function DeepShelf() {
  const t = useTranslations("HovApp.deep");
  const locale = useLocale();
  const { account, sim } = useAppAccount();
  const [list, setList] = useState<Saved[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!account || sim) return setList([]);
    const { data } = await supabaseBrowser().from("app_deep_readings").select("id, kind, subject, title, body, created_at").order("created_at", { ascending: false }).limit(60);
    setList((data ?? []) as Saved[]);
  }, [account?.id, sim?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);
  if (!list?.length) return null;
  return (
    <section id="deep" className="scroll-mt-24">
      <h2 className="mb-3 font-display text-2xl">{t("shelf")}</h2>
      <ul className="space-y-2">
        {list.map((x) => (
          <li key={x.id} className="rounded-2xl border border-white/10 bg-white/[0.03]">
            <button type="button" onClick={() => setOpen(open === x.id ? null : x.id)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
              <span className="min-w-0">
                <span className="block text-[11px] tracking-[0.18em] text-[color:var(--app-gold)] uppercase">{t(`kind.${x.kind}`)} · {new Date(x.created_at).toLocaleDateString(locale)}</span>
                <span className="mt-1 block truncate font-display text-lg">{x.title || x.subject}</span>
              </span>
              <span aria-hidden className="text-[color:var(--app-ink)]/50">{open === x.id ? "−" : "+"}</span>
            </button>
            {open === x.id && (
              <div className="border-t border-white/10 p-4">
                <Body text={x.body} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => printDeep(x.title || x.subject, x.body, t(`kind.${x.kind}`))} className="min-h-10 rounded-full border border-white/20 px-4 text-[11px] tracking-[0.16em] uppercase">{t("pdf")}</button>
                  <button type="button" onClick={async () => { if (!window.confirm(t("delQ"))) return; await supabaseBrowser().from("app_deep_readings").delete().eq("id", x.id); setList((l) => (l ?? []).filter((y) => y.id !== x.id)); }} className="min-h-10 rounded-full px-4 text-[11px] tracking-[0.16em] text-red-300 uppercase">{t("del")}</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
