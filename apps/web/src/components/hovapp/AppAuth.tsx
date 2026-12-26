"use client";
import { EmergencyNote, useClosed } from "@/components/ui/EmergencyNote";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { useAppConfig } from "./AppConfig";
import { say3 } from "@/lib/app-brand";
import { nativeShell, openOutside } from "@/lib/native";

type Mode = "login" | "register" | "forgot";

/** Only paths of this site, so a crafted link cannot send people elsewhere after sign-in. */
function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/hovapp/me";
  return raw.replace(/^\/(en|pl|it)(?=\/|$)/, "") || "/hovapp";
}
const callback = (locale: string, next: string) => `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(`/${locale}${next}`)}`;
/** A full load after signing in, so the server reads the new session at once. */
const goIn = (next: string, locale: string) => window.location.assign(`/${locale}${next}`);

/**
 * Sign in, sign up and forgotten password inside the HOV APP, in the app's style.
 * One House of Venus account for the shop, the site and the app (the same Supabase account): an account made here
 * works on the site, and one made on the site works here.
 */
export function AppAuth() {
  const t = useTranslations("HovApp.auth");
  const ta = useTranslations("Auth");
  const locale = useLocale();
  const q = useSearchParams();
  const next = safeNext(q.get("next"));
  const signupOn = useFeature("appSignup");
  const { brand } = useAppConfig();
  const { oauth } = useSiteUi();
  const want = q.get("mode");
  const [mode, setMode] = useState<Mode>(want === "register" && signupOn ? "register" : want === "forgot" ? "forgot" : "login");
  const [busy, setBusy] = useState("");
  const closed = useClosed("join");
  const [error, setError] = useState(q.get("error") === "link" ? ta("errors.link") : "");
  const [sent, setSent] = useState("");
  const [show, setShow] = useState(false);
  const appName = say3(brand.name, locale) || "HOV APP";

  const field = "mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-black/30 px-4 text-[15px] text-[color:var(--app-ink)] outline-none transition placeholder:text-[color:var(--app-ink)]/35 focus:border-[color:var(--app-gold)] focus:ring-2 focus:ring-[color:var(--app-gold)]/30";
  const label = "text-[11px] tracking-[0.18em] text-[color:var(--app-ink)]/60 uppercase";
  const gold = "flex min-h-12 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-4 text-center text-[11px] leading-tight font-medium tracking-[0.2em] text-[#1A0410] uppercase disabled:opacity-50";
  const providers = (["google", "facebook", "apple"] as const).filter((k) => oauth?.[k]);

  const oauthGo = async (p: (typeof providers)[number]) => {
    setBusy(p);
    setError("");
    // Google and Facebook refuse sign-in inside an app's web view: the Android app opens it in a browser tab, and
    // the return link (an App Link to /api/auth/callback) comes back into the app, which finishes the sign-in.
    const inApp = nativeShell() === "android";
    const { data, error } = await supabaseBrowser().auth.signInWithOAuth({ provider: p, options: { redirectTo: callback(locale, next), skipBrowserRedirect: inApp } });
    if (error) { setBusy(""); setError(ta("oauthError")); return; }
    if (inApp && data?.url) { openOutside(data.url); setTimeout(() => setBusy(""), 4000); }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setError("");
    const sb = supabaseBrowser();
    if (mode === "forgot") {
      setBusy("form");
      await sb.auth.resetPasswordForEmail(email, { redirectTo: callback(locale, "/reset-password") });
      setBusy("");
      return setSent(t("resetSent"));
    }
    if (mode === "login") {
      setBusy("form");
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setBusy(""); return setError(error.message.includes("confirm") ? ta("errors.unconfirmed") : ta("errors.credentials")); }
      const { data: p } = await sb.from("profiles").select("locale").eq("id", data.user.id).single();
      return goIn(next, ["pl", "en", "it"].includes(p?.locale) ? p!.locale : locale);
    }
    if (closed) return setError(closed);
    if (password.length < 8) return setError(ta("errors.short"));
    setBusy("form");
    const lang = String(f.get("locale") || locale);
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callback(lang, next), data: { full_name: String(f.get("name") ?? "").trim(), locale: lang, newsletter: f.get("newsletter") === "on", signup_from: "app" } },
    });
    setBusy("");
    if (error) return setError(error.message.toLowerCase().includes("registered") ? ta("errors.exists") : error.message);
    if (data.session) goIn(next, lang);
    else setSent(ta("checkEmail", { email }));
  };

  const tab = (m: Mode) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); setSent(""); }}
      className={cn("h-11 flex-1 rounded-full px-3 text-center text-[11px] leading-tight tracking-[0.14em] uppercase transition", mode === m ? "bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "text-[color:var(--app-ink)]/65")}>
      {t(`tab.${m}`)}
    </button>
  );

  return (
    <section className="mx-auto w-full max-w-md px-5 pt-6 pb-16">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/40 p-6 shadow-[0_30px_80px_-30px_rgb(var(--app-halo)/.55)]">
        <span aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 animate-[hov-breathe_7s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgb(var(--app-halo)/.45),transparent_70%)]" />
        <p className="relative text-center text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{appName}</p>
        <h1 className="relative mt-3 text-center font-display text-3xl leading-tight">{t(`title.${mode}`)}</h1>
        <p className="relative mx-auto mt-2 max-w-xs text-center text-sm leading-relaxed text-[color:var(--app-ink)]/65">{t("one")}</p>

        {mode !== "forgot" && signupOn && (
          <div role="tablist" className="relative mt-6 flex gap-1 rounded-full border border-white/10 bg-black/25 p-1">{tab("login")}{tab("register")}</div>
        )}

        {sent ? (
          <p role="status" className="relative mt-6 rounded-2xl border border-[color:var(--app-gold)]/40 bg-black/30 p-5 text-sm leading-relaxed">{sent}</p>
        ) : (
          <form onSubmit={submit} className="relative mt-6 space-y-4">
            {mode === "register" && <EmergencyNote k="join" app />}
            {mode === "register" && (
              <label className="block"><span className={label}>{ta("name")}</span><input name="name" autoComplete="name" required maxLength={120} className={field} /></label>
            )}
            <label className="block"><span className={label}>{ta("email")}</span><input name="email" type="email" autoComplete="email" required className={field} /></label>
            {mode !== "forgot" && (
              <label className="block">
                <span className="flex items-center justify-between gap-3">
                  <span className={label}>{ta("password")}</span>
                  {mode === "login" && <button type="button" onClick={() => { setMode("forgot"); setError(""); }} className="text-[11px] tracking-[0.14em] text-[color:var(--app-ink)]/55 uppercase">{ta("forgotLink")}</button>}
                </span>
                <span className="relative block">
                  <input name="password" type={show ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : undefined} className={cn(field, "pr-20")} />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute top-1/2 right-2 mt-0.5 h-9 -translate-y-1/2 rounded-lg px-3 text-[11px] tracking-[0.09em] text-[color:var(--app-ink)]/60 uppercase">{t(show ? "hide" : "show")}</button>
                </span>
                {mode === "register" && <span className="mt-1.5 block text-xs text-[color:var(--app-ink)]/50">{ta("passwordHint")}</span>}
              </label>
            )}
            {mode === "register" && (
              <>
                <label className="block">
                  <span className={label}>{ta("language")}</span>
                  <select name="locale" defaultValue={locale} className={field}>
                    <option value="pl">Polski</option><option value="en">English</option><option value="it">Italiano</option>
                  </select>
                </label>
                <label className="flex items-start gap-3 text-sm text-[color:var(--app-ink)]/70">
                  <input type="checkbox" name="newsletter" className="mt-1 h-4 w-4 shrink-0 accent-[var(--app-gold)]" />
                  <span>{ta("newsletter")}</span>
                </label>
                <label className="flex items-start gap-3 text-sm text-[color:var(--app-ink)]/70">
                  <input type="checkbox" required className="mt-1 h-4 w-4 shrink-0 accent-[var(--app-gold)]" />
                  <span>{ta.rich("terms", { terms: (c) => <Link href="/terms" className="underline">{c}</Link>, privacy: (c) => <Link href="/privacy" className="underline">{c}</Link> })}</span>
                </label>
              </>
            )}
            {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">{error}</p>}
            <button type="submit" disabled={!!busy} className={gold}>{busy === "form" ? ta("wait") : t(`go.${mode}`)}</button>
            {mode === "forgot" && <button type="button" onClick={() => setMode("login")} className="block w-full text-center text-[11px] tracking-[0.14em] text-[color:var(--app-ink)]/60 uppercase">← {ta("backToLogin")}</button>}
          </form>
        )}

        {mode !== "forgot" && !sent && providers.length > 0 && (
          <div className="relative mt-5 space-y-2">
            <p className="flex items-center gap-3 text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/45 uppercase before:h-px before:flex-1 before:bg-white/10 after:h-px after:flex-1 after:bg-white/10">{ta("or")}</p>
            {providers.map((p) => (
              <button key={p} type="button" disabled={!!busy} onClick={() => void oauthGo(p)} className="flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-4 text-center text-[11px] leading-tight tracking-[0.14em] uppercase disabled:opacity-50">
                {busy === p ? ta("wait") : ta("continueWith", { provider: p[0]!.toUpperCase() + p.slice(1) })}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="mt-5 text-center text-xs leading-relaxed text-[color:var(--app-ink)]/50">{t("sync")}</p>
    </section>
  );
}
