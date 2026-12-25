"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { buttonClass, fieldClass, labelClass } from "@/components/auth/AuthShell";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link, useRouter } from "@/i18n/navigation";
import { deleteChart, saveChart } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { passportQs } from "@/lib/passports";

/** The saved person, opened as "someone else" everywhere (never your own profile). */
const pqs = (c: { id: string; label: string; birth_date: string; birth_time: string | null; birth_city_id: number | null }) =>
  passportQs({ id: c.id, name: c.label, date: c.birth_date, time: c.birth_time, cityId: c.birth_city_id });

export type SavedChart = {
  id: string;
  label: string;
  relation: string;
  birth_date: string;
  birth_time: string | null;
  birth_city_id: number | null;
  birth_city_name: string | null;
  sun_sign: string | null;
  moon_sign: string | null;
  venus_sign: string | null;
  ascendant_sign: string | null;
};

const RELATIONS = ["partner", "friend", "family", "client", "other"] as const;

/** The birth dates kept in the account: open them in every tool, edit, recalculate or delete. */
export function SavedCharts({ charts, signNames, cityOf }: { charts: SavedChart[]; signNames: Record<string, string>; cityOf: Record<string, CityOption | null> }) {
  const t = useTranslations("Account.saved");
  const tc = useTranslations("Calculator.form");
  const [editing, setEditing] = useState<string | null>(charts.length ? null : "__new");
  return (
    <div className="space-y-4">
      {charts.length === 0 && editing !== "__new" && <p className="text-sm text-muted">{t("empty")}</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {charts.map((c) =>
          editing === c.id ? (
            <li key={c.id} className="md:col-span-2">
              <ChartForm initial={c} city={cityOf[c.id] ?? null} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={c.id} className="group relative overflow-hidden rounded-2xl border border-hairline p-5 transition-colors hover:border-gold">
              {c.venus_sign && <SignGlyph sign={c.venus_sign as Sign} variant="emblem" className="pointer-events-none absolute -top-4 -right-4 h-28 w-28 opacity-25 transition duration-700 group-hover:rotate-12 group-hover:opacity-50" />}
              <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t(`relations.${(RELATIONS as readonly string[]).includes(c.relation) ? c.relation : "other"}`)}</p>
              <p className="mt-2 font-display text-2xl leading-tight">{c.label}</p>
              <p className="mt-1 font-mono text-xs text-muted">
                {c.birth_date}
                {c.birth_time ? ` · ${c.birth_time.slice(0, 5)}` : ""}
                {c.birth_city_name ? ` · ${c.birth_city_name}` : ""}
              </p>
              <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                {(["sun_sign", "venus_sign", "moon_sign", "ascendant_sign"] as const).map((k) => (
                  <div key={k} className="border border-hairline px-1 py-2">
                    <dt className="text-[11px] tracking-[0.11em] text-muted uppercase">{t(`points.${k}`)}</dt>
                    <dd className="mt-1 flex flex-col items-center gap-1 text-[11px]">
                      {c[k] ? (
                        <>
                          <SignGlyph sign={c[k] as Sign} className="h-4 w-4 text-gold" />
                          {signNames[c[k]!]}
                        </>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] tracking-[0.16em] uppercase">
                <Link href={`/calculator?${pqs(c)}`} className="hover:text-gold">{t("passport")} →</Link>
                <Link href={`/matrix?${pqs(c)}`} className="hover:text-gold">{t("matrix")} →</Link>
                <Link href={`/numerology?${pqs(c)}`} className="hover:text-gold">{t("numerology")} →</Link>
                <button type="button" onClick={() => setEditing(c.id)} className="ml-auto text-muted hover:text-ink">{t("edit")}</button>
              </div>
            </li>
          ),
        )}
      </ul>
      {editing === "__new" ? (
        <ChartForm onDone={() => setEditing(null)} />
      ) : (
        <button type="button" onClick={() => setEditing("__new")} className="inline-flex h-12 items-center gap-3 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase transition-colors hover:bg-ink hover:text-bg">
          <Icon name="plus" className="h-4 w-4" /> {t("add")}
        </button>
      )}
      <p className="text-xs text-muted">{tc("cityHint")}</p>
    </div>
  );
}

function ChartForm({ initial, city: initialCity = null, onDone }: { initial?: SavedChart; city?: CityOption | null; onDone: () => void }) {
  const t = useTranslations("Account.saved");
  const tc = useTranslations("Calculator.form");
  const router = useRouter();
  const [label, setLabel] = useState(initial?.label ?? "");
  const [relation, setRelation] = useState(initial?.relation ?? "partner");
  const [date, setDate] = useState(initial?.birth_date ?? "");
  const [time, setTime] = useState(initial?.birth_time?.slice(0, 5) ?? "");
  const [city, setCity] = useState<CityOption | null>(initialCity);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="grid grid-cols-1 gap-6 border border-gold/50 bg-gold/[0.03] p-5 md:grid-cols-2 md:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        setErr("");
        start(async () => {
          const r = await saveChart({ id: initial?.id, label, relation, date, time: time || undefined, cityId: city?.id ?? null });
          if (!r.ok) return setErr(t(`errors.${r.error}`));
          router.refresh();
          onDone();
        });
      }}
    >
      <label className="block">
        <span className={labelClass}>{t("label")}</span>
        <input required maxLength={60} value={label} onChange={(e) => setLabel(e.target.value)} className={fieldClass} placeholder={t("labelPh")} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("relation")}</span>
        <select value={relation} onChange={(e) => setRelation(e.target.value)} className={cn(fieldClass, "bg-transparent")}>
          {RELATIONS.map((r) => <option key={r} value={r}>{t(`relations.${r}`)}</option>)}
        </select>
      </label>
      <label className="block">
        <span className={labelClass}>{tc("date")}</span>
        <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{tc("time")} · {tc("optional")}</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldClass} />
      </label>
      <div className="md:col-span-2">
        <CityField tone="light" label={tc("city")} hint={tc("cityHint")} placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={setCity} />
      </div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button type="submit" disabled={pending} className={`${buttonClass} w-auto px-8`}>
          <Icon name="star" className="h-4 w-4" /> {pending ? t("saving") : initial ? t("recalc") : t("save")}
        </button>
        <button type="button" onClick={onDone} className="h-12 px-4 text-[11px] tracking-[0.24em] text-muted uppercase hover:text-ink">{t("cancel")}</button>
        {initial && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!confirm(t("deleteConfirm"))) return;
              start(async () => {
                const r = await deleteChart(initial.id);
                if (!r.ok) return setErr(t("errors.save"));
                router.refresh();
                onDone();
              });
            }}
            className="ml-auto inline-flex h-12 items-center gap-2 px-4 text-[11px] tracking-[0.24em] text-red-700 uppercase hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
          >
            <Icon name="trash" className="h-4 w-4" /> {t("delete")}
          </button>
        )}
        {err && <p role="alert" className="w-full text-sm text-red-700">{err}</p>}
      </div>
    </form>
  );
}
