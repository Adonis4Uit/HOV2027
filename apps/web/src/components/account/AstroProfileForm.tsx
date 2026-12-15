"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { buttonClass, fieldClass, labelClass } from "@/components/auth/AuthShell";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { clearAstroProfile, saveAstroProfile } from "@/lib/actions/account";
import { forgetBirth } from "@/components/auth/useBirth";

/** Birth data; every save recalculates the chart. */
export function AstroProfileForm({ initial, updatedAt }: { initial: { date: string; time: string; city: CityOption | null; cityName?: string }; updatedAt: string | null }) {
  const t = useTranslations("Account.profile");
  const tc = useTranslations("Calculator.form");
  const fmt = useFormatter();
  const router = useRouter();
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [city, setCity] = useState<CityOption | null>(initial.city);
  const [typed, setTyped] = useState(initial.city ? "" : initial.cityName ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid grid-cols-1 gap-8 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (time && !city && !typed.trim()) return setMsg({ ok: false, text: t("needCity") });
        start(async () => {
          const r = await saveAstroProfile({ date, time: time || undefined, cityId: city?.id ?? null, cityName: city ? undefined : typed });
          setMsg(r.ok ? { ok: true, text: t("saved") } : { ok: false, text: t(`errors.${r.error}`) });
          if (r.ok) router.refresh();
        });
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("date")}</span>
        <input type="date" required value={date} min="1900-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("time")} · <span className="normal-case tracking-normal">{t("optional")}</span></span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldClass} />
      </label>
      <div className="md:col-span-2">
        <CityField tone="light" label={t("city")} hint={tc("cityHint")} placeholder={typed || tc("cityPlaceholder")} emptyText={t("cityTyped")} value={city} onChange={setCity} onText={setTyped} />
      </div>
      <div className="flex flex-col gap-4 md:col-span-2 md:flex-row md:items-center">
        <button type="submit" disabled={pending} className={`${buttonClass} md:w-auto md:px-10`}>
          <Icon name="star" className="h-4 w-4" /> {pending ? t("saving") : updatedAt ? t("recalculate") : t("save")}
        </button>
        {msg && <p role="status" className={msg.ok ? "text-sm text-gold" : "text-sm text-red-700"}>{msg.text}</p>}
        {updatedAt && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!confirm(t("clearConfirm"))) return;
              start(async () => {
                const r = await clearAstroProfile();
                if (r.ok) {
                  forgetBirth();
                  setDate("");
                  setTime("");
                  setCity(null);
                  setTyped("");
                  setMsg({ ok: true, text: t("cleared") });
                  router.refresh();
                } else setMsg({ ok: false, text: t("errors.save") });
              });
            }}
            className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-muted uppercase hover:text-red-700 md:order-last md:ml-auto"
          >
            <Icon name="trash" className="h-3.5 w-3.5" /> {t("clear")}
          </button>
        )}
        {updatedAt && !msg && <p className="text-xs text-muted">{t("updated", { date: fmt.dateTime(new Date(updatedAt), { dateStyle: "medium", timeStyle: "short" }) })}</p>}
      </div>
    </form>
  );
}
