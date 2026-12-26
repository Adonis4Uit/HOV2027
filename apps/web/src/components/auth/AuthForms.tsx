"use client";
import { EmergencyNote, useClosed } from "@/components/ui/EmergencyNote";
import { useSiteUi } from "@/components/ui/SiteUi";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { buttonClass, fieldClass, labelClass } from "./AuthShell";
import { rememberBirth } from "./useBirth";

/** Only same-site paths, so a crafted link cannot send people elsewhere after sign-in. */
/**
 * After signing in or up, open the next page with a full load: the server then reads the new session cookies at once.
 * (A client replace followed by a refresh could leave the old page on screen under the new address.)
 */
function goSignedIn(next: string, locale: string) {
  const path = next.startsWith("/") ? next : "/account";
  window.location.assign(`/${locale}${path === "/" ? "" : path}`);
}

function safeNext(raw: string | null, fallback = "/account") {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw.replace(/^\/(en|pl|it)(?=\/|$)/, "") || "/";
}

function callbackUrl(locale: string, next: string) {
  return `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(`/${locale}${next}`)}`;
}

function Message({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-3 border-l-2 py-2 pl-4 text-sm ${kind === "error" ? "border-red-700 text-red-800 dark:text-red-300" : "border-gold"}`}>
      {children}
    </p>
  );
}

/** "Continue with …": only the providers switched on in the dashboard (and enabled in Supabase) are shown. */
function OAuthButtons({ next }: { next: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const { oauth } = useSiteUi();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const on = (["google", "facebook", "apple"] as const).filter((k) => oauth?.[k]);
  if (!on.length) return null;
  const go = async (provider: (typeof on)[number]) => {
    setBusy(provider);
    setError("");
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl(locale, next) } });
    if (error) {
      setBusy("");
      setError(t("oauthError"));
    }
  };
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-4 text-[11px] tracking-[0.19em] text-muted uppercase before:h-px before:flex-1 before:bg-hairline after:h-px after:flex-1 after:bg-hairline">{t("or")}</p>
      {on.map((k) => (
        <button key={k} type="button" disabled={!!busy} onClick={() => void go(k)} className="flex h-12 w-full items-center justify-center gap-3 border border-hairline text-[11px] tracking-[0.22em] uppercase transition-colors hover:border-ink disabled:opacity-50">
          {busy === k ? t("wait") : t("continueWith", { provider: k[0]!.toUpperCase() + k.slice(1) })}
        </button>
      ))}
      {error && <Message kind="error">{error}</Message>}
      <p className="text-center text-xs leading-relaxed text-muted">{t("oauthNote")}</p>
    </div>
  );
}

/** `defaultNext`: where to go after signing in when the address has no ?next= (the team entrance goes home). */
export function LoginForm({ defaultNext }: { defaultNext?: string } = {}) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const params = useSearchParams();
  const next = safeNext(params.get("next") ?? defaultNext ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "link" ? t("errors.link") : "");
  return (
    <form
      className="space-y-7"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        const sb = supabaseBrowser();
        const { data, error } = await sb.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
        if (error) {
          setBusy(false);
          return setError(error.message.includes("confirm") ? t("errors.unconfirmed") : t("errors.credentials"));
        }
        const { data: p } = await sb.from("profiles").select("locale").eq("id", data.user.id).single();
        setBusy(false);
        const preferred = ["pl", "en", "it"].includes(p?.locale) ? p!.locale : locale;
        goSignedIn(next, preferred);
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("email")}</span>
        <input name="email" type="email" autoComplete="email" required className={fieldClass} />
      </label>
      <label className="block">
        <span className="flex items-center justify-between">
          <span className={labelClass}>{t("password")}</span>
          <Link href="/forgot-password" className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{t("forgotLink")}</Link>
        </span>
        <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </label>
      {error && <Message kind="error">{error}</Message>}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? t("wait") : t("signIn")} <Icon name="arrow" className="h-4 w-4" />
      </button>
      <OAuthButtons next={next} />
      <p className="text-center text-sm text-muted">
        {t("noAccount")}{" "}
        <Link href={`/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="border-b border-ink pb-0.5 text-ink">{t("createAccount")}</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const next = safeNext(useSearchParams().get("next"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const tp = useTranslations("Account.profile");
  const tc = useTranslations("Calculator.form");
  const [sky, setSky] = useState(false), closed = useClosed("join");
  const [bDate, setBDate] = useState("");
  const [bTime, setBTime] = useState("");
  const [city, setCity] = useState<CityOption | null>(null);
  const [typed, setTyped] = useState("");
  if (sent) return <Message kind="ok"><Icon name="mail" className="mt-0.5 h-4 w-4 text-gold" /> {t("checkEmail", { email: sent })}</Message>;
  if (closed) return <div className="space-y-7"><EmergencyNote k="join" /><p className="text-center"><Link href="/login" className="inline-flex min-h-12 items-center border-b border-ink">{t("signIn")}</Link></p></div>;
  return (
    <form
      className="space-y-7"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const email = String(f.get("email")).trim();
        const password = String(f.get("password"));
        if (password.length < 8) return setError(t("errors.short"));
        setBusy(true);
        setError("");
        const { data, error } = await supabaseBrowser().auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: callbackUrl(locale, next),
            data: {
              full_name: String(f.get("name")).trim(),
              locale: String(f.get("locale") || locale),
              newsletter: f.get("newsletter") === "on",
              gender: ["f", "m", "x"].includes(String(f.get("gender"))) ? String(f.get("gender")) : null,
              ...(bDate ? { birth_date: bDate, birth_time: bTime || null, birth_city_id: city?.id ?? null, birth_city_name: city ? null : typed.trim() || null } : {}),
            },
          },
        });
        setBusy(false);
        if (error) return setError(error.message.toLowerCase().includes("registered") ? t("errors.exists") : error.message);
        if (bDate) rememberBirth({ date: bDate, time: bTime, city });
        if (data.session) {
          goSignedIn(next, String(f.get("locale") || locale));
        } else setSent(email);
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("name")}</span>
        <input name="name" autoComplete="name" required maxLength={120} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("email")}</span>
        <input name="email" type="email" autoComplete="email" required className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("password")}</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} className={fieldClass} />
        <span className="mt-2 block text-xs text-muted">{t("passwordHint")}</span>
      </label>
      <fieldset>
        <legend className={labelClass}>{t("genderLabel")}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["f", "m", "x", "none"] as const).map((g) => (
            <label key={g} className="cursor-pointer">
              <input type="radio" name="gender" value={g} defaultChecked={g === "none"} className="peer sr-only" />
              <span className="inline-flex h-10 items-center border border-hairline px-4 text-[11px] tracking-[0.16em] text-muted uppercase transition peer-checked:border-gold peer-checked:bg-gold/10 peer-checked:text-ink peer-focus-visible:ring-2 peer-focus-visible:ring-gold">{t(`gender.${g}`)}</span>
            </label>
          ))}
        </div>
        <span className="mt-2 block text-xs text-muted">{t("genderHint")}</span>
      </fieldset>
      <div className="border border-hairline">
        <button type="button" onClick={() => setSky((v) => !v)} aria-expanded={sky} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
          <span className="flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase"><Icon name="star" className="h-4 w-4 text-gold" /> {t("skyTitle")}</span>
          <span className={`text-gold transition-transform duration-300 ${sky ? "rotate-45" : ""}`}>+</span>
        </button>
        <div className={`grid transition-[grid-template-rows] duration-500 ease-[var(--hov-ease)] ${sky ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <div className="space-y-6 px-4 pt-1 pb-5">
              <p className="text-xs text-muted">{t("skyLead")}</p>
              <div className="grid grid-cols-2 gap-4">
                <label className="block"><span className={labelClass}>{tp("date")}</span><input type="date" value={bDate} min="1900-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBDate(e.target.value)} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{tp("time")}</span><input type="time" value={bTime} onChange={(e) => setBTime(e.target.value)} className={fieldClass} /></label>
              </div>
              <CityField tone="light" label={tp("city")} hint={tc("cityHint")} placeholder={tc("cityPlaceholder")} emptyText={tp("cityTyped")} value={city} onChange={setCity} onText={setTyped} />
            </div>
          </div>
        </div>
      </div>
      <label className="block">
        <span className={labelClass}>{t("language")}</span>
        <select name="locale" defaultValue={locale} className={fieldClass}>
          <option value="pl">Polski</option>
          <option value="en">English</option>
          <option value="it">Italiano</option>
        </select>
        <span className="mt-2 block text-xs text-muted">{t("languageHint")}</span>
      </label>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="newsletter" className="mt-1 accent-[var(--hov-gold,#B08D57)]" />
        {t("newsletter")}
      </label>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" required className="mt-1 accent-[var(--hov-gold,#B08D57)]" />
        <span>
          {t.rich("terms", {
            terms: (c) => <Link href="/terms" className="underline">{c}</Link>,
            privacy: (c) => <Link href="/privacy" className="underline">{c}</Link>,
          })}
        </span>
      </label>
      {error && <Message kind="error">{error}</Message>}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? t("wait") : t("createAccount")} <Icon name="arrow" className="h-4 w-4" />
      </button>
      <OAuthButtons next={next} />
      <p className="text-center text-sm text-muted">
        {t("haveAccount")} <Link href="/login" className="border-b border-ink pb-0.5 text-ink">{t("signIn")}</Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const expired = useSearchParams().get("error") === "link";
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (sent) return <Message kind="ok"><Icon name="mail" className="mt-0.5 h-4 w-4 text-gold" /> {t("resetSent")}</Message>;
  return (
    <form
      className="space-y-7"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await supabaseBrowser().auth.resetPasswordForEmail(String(new FormData(e.currentTarget).get("email")).trim(), {
          redirectTo: callbackUrl(locale, "/reset-password"),
        });
        setBusy(false);
        setSent(true);
      }}
    >
      {expired && <Message kind="error">{t("errors.resetExpired")}</Message>}
      <label className="block">
        <span className={labelClass}>{t("email")}</span>
        <input name="email" type="email" autoComplete="email" required className={fieldClass} />
      </label>
      <button type="submit" disabled={busy} className={buttonClass}>{busy ? t("wait") : t("sendReset")}</button>
      <p className="text-center text-sm"><Link href="/login" className="text-muted hover:text-ink">← {t("backToLogin")}</Link></p>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-7"
      onSubmit={async (e) => {
        e.preventDefault();
        const password = String(new FormData(e.currentTarget).get("password"));
        if (password.length < 8) return setError(t("errors.short"));
        setBusy(true);
        const { error } = await supabaseBrowser().auth.updateUser({ password });
        setBusy(false);
        if (error) return setError(t("errors.resetExpired"));
        goSignedIn("/account", locale);
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("newPassword")}</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} className={fieldClass} />
      </label>
      {error && <Message kind="error">{error}</Message>}
      <button type="submit" disabled={busy} className={buttonClass}>{busy ? t("wait") : t("savePassword")}</button>
    </form>
  );
}
