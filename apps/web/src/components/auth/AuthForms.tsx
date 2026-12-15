"use client";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { buttonClass, fieldClass, labelClass } from "./AuthShell";

/** Only same-site paths, so a crafted link cannot send people elsewhere after sign-in. */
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

export function LoginForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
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
        router.replace(next, { locale: preferred });
        router.refresh();
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("email")}</span>
        <input name="email" type="email" autoComplete="email" required className={fieldClass} />
      </label>
      <label className="block">
        <span className="flex items-center justify-between">
          <span className={labelClass}>{t("password")}</span>
          <Link href="/forgot-password" className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{t("forgotLink")}</Link>
        </span>
        <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </label>
      {error && <Message kind="error">{error}</Message>}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? t("wait") : t("signIn")} <Icon name="arrow" className="h-4 w-4" />
      </button>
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
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  if (sent) return <Message kind="ok"><Icon name="mail" className="mt-0.5 h-4 w-4 text-gold" /> {t("checkEmail", { email: sent })}</Message>;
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
            data: { full_name: String(f.get("name")).trim(), locale: String(f.get("locale") || locale), newsletter: f.get("newsletter") === "on" },
          },
        });
        setBusy(false);
        if (error) return setError(error.message.toLowerCase().includes("registered") ? t("errors.exists") : error.message);
        if (data.session) {
          router.replace(next, { locale: String(f.get("locale") || locale) });
          router.refresh();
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
  const router = useRouter();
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
        router.replace("/account");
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
