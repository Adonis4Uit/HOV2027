"use client";
import { useNotice } from "@/components/ui/Notices";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { buttonClass, fieldClass, labelClass } from "@/components/auth/AuthShell";
import { usePathname, useRouter } from "@/i18n/navigation";
import { saveSettings, setMyTheme } from "@/lib/actions/account";
import { useTheme } from "next-themes";
import { useEffect } from "react";
import { MondayChoice } from "@/components/mine/MondayAndPause";
import { BagReminderChoice } from "@/components/bag/BagKeep";
import { supabaseBrowser } from "@/lib/supabase/client";

type Initial = { full_name: string; phone: string; locale: string; newsletter: boolean; venus_alerts?: boolean; notify_off?: string[]; address: Record<string, string>; gender?: string | null };

export function SettingsForm({ email, initial }: { email: string; initial: Initial }) {
  const t = useTranslations("Account.settings");
  const notice = useNotice();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [pw, setPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const a = initial.address;
  return (
    <div className="space-y-14">
      <form
        className="grid grid-cols-1 gap-8 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const s = (k: string) => String(f.get(k) ?? "");
          start(async () => {
            const r = await saveSettings({
              full_name: s("full_name"),
              phone: s("phone"),
              locale: s("locale"),
              newsletter: f.get("newsletter") === "on",
              venus_alerts: f.get("venus_alerts") === "on",
              notify_off: ["order", "reading", "live", "reply", "message", "wall", "like", "venus"].filter((k) => f.get(`notify_${k}`) !== "on"),
              gender: s("gender"),
              address: { line1: s("line1"), line2: s("line2"), city: s("city"), postcode: s("postcode"), country: s("country") },
            });
            setMsg(r.ok ? t("saved") : t("error"));
            if (r.ok) notice("settings_saved");
            if (r.ok && s("locale") !== initial.locale) router.replace(path, { locale: s("locale") });
            else router.refresh();
          });
        }}
      >
        <label className="block md:col-span-2">
          <span className={labelClass}>{t("email")}</span>
          <input value={email} disabled className={`${fieldClass} text-muted`} />
        </label>
        <label className="block"><span className={labelClass}>{t("name")}</span><input name="full_name" defaultValue={initial.full_name} maxLength={120} className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t("phone")}</span><input name="phone" type="tel" defaultValue={initial.phone} maxLength={40} className={fieldClass} /></label>
        <label className="block md:col-span-2">
          <span className={labelClass}>{t("genderLabel")}</span>
          <select name="gender" defaultValue={initial.gender ?? ""} className={fieldClass}>
            <option value="">{t("gender.none")}</option>
            <option value="f">{t("gender.f")}</option>
            <option value="m">{t("gender.m")}</option>
            <option value="x">{t("gender.x")}</option>
          </select>
        </label>
        <p className="mt-4 text-[11px] tracking-[0.28em] text-muted uppercase md:col-span-2">{t("address")}</p>
        <label className="block md:col-span-2"><span className={labelClass}>{t("line1")}</span><input name="line1" defaultValue={a.line1} autoComplete="address-line1" className={fieldClass} /></label>
        <label className="block md:col-span-2"><span className={labelClass}>{t("line2")}</span><input name="line2" defaultValue={a.line2} autoComplete="address-line2" className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t("postcode")}</span><input name="postcode" defaultValue={a.postcode} autoComplete="postal-code" className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t("city")}</span><input name="city" defaultValue={a.city} autoComplete="address-level2" className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t("country")}</span><input name="country" defaultValue={a.country || "Polska"} autoComplete="country-name" className={fieldClass} /></label>
        <label className="block">
          <span className={labelClass}>{t("language")}</span>
          <select name="locale" defaultValue={initial.locale} className={fieldClass}>
            <option value="en">English</option>
            <option value="pl">Polski</option>
            <option value="it">Italiano</option>
          </select>
        </label>
        <div className="block">
          <span className={labelClass}>{t("theme")}</span>
          <ThemeChoice light={t("themeLight")} dark={t("themeDark")} />
        </div>
        <label className="flex items-center gap-3 text-sm md:col-span-2">
          <input type="checkbox" name="newsletter" defaultChecked={initial.newsletter} /> {t("newsletter")}
        </label>
        <label className="flex items-start gap-3 text-sm md:col-span-2">
          <input type="checkbox" name="venus_alerts" defaultChecked={!!initial.venus_alerts} className="mt-1" />
          <span>{t("venusAlerts")}<span className="mt-1 block text-xs text-muted">{t("venusAlertsHint")}</span></span>
        </label>
        <BagReminderChoice />
        <MondayChoice className="md:col-span-2" />
        <fieldset className="md:col-span-2">
          <legend className={labelClass}>{t("notify")}</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(["order", "reading", "live", "reply", "message", "wall", "like", "venus"] as const).map((k) => (
              <label key={k} className="flex items-center gap-3 text-sm">
                <input type="checkbox" name={`notify_${k}`} defaultChecked={!(initial.notify_off ?? []).includes(k)} /> {t(`notifyKinds.${k}`)}
              </label>
            ))}
          </div>
          <button type="button" onClick={(e) => { e.currentTarget.closest("fieldset")?.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((i) => { i.checked = true; }); }} className="mt-3 text-[11px] tracking-[0.16em] text-muted uppercase underline underline-offset-4 hover:text-ink">{t("notifyDefault")}</button>
        </fieldset>
        <div className="flex items-center gap-4 md:col-span-2">
          <button type="submit" disabled={pending} className={`${buttonClass} md:w-auto md:px-10`}>{pending ? t("saving") : t("save")}</button>
          {msg && <p role="status" className="text-sm text-gold">{msg}</p>}
        </div>
      </form>

      <form
        id="password"
        className="scroll-mt-32 grid grid-cols-1 gap-6 border-t border-hairline pt-10 md:grid-cols-[1fr_auto] md:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pw.length < 8) return setPwMsg(t("pwShort"));
          const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
          setPwMsg(error ? t("error") : t("pwSaved"));
          setPw("");
        }}
      >
        <label className="block">
          <span className={labelClass}>{t("newPassword")}</span>
          <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={fieldClass} />
        </label>
        <button type="submit" className="h-12 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("changePassword")}</button>
        {pwMsg && <p role="status" className="text-sm text-muted md:col-span-2">{pwMsg}</p>}
      </form>
    </div>
  );
}

/** Light or dark, applied at once and saved in the profile. */
function ThemeChoice({ light, dark }: { light: string; dark: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = mounted ? resolvedTheme : "light";
  return (
    <div className="mt-2 grid grid-cols-2 border border-hairline">
      {(["light", "dark"] as const).map((x) => (
        <button key={x} type="button" aria-pressed={current === x} onClick={() => { setTheme(x); void setMyTheme(x); }} className={`h-11 text-[11px] tracking-[0.2em] uppercase transition-colors ${current === x ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>
          {x === "light" ? light : dark}
        </button>
      ))}
    </div>
  );
}
