"use client";
import { AwayCard } from "./AwayCard";
import { ChatHelpCard } from "./ChatHelpCard";
import { NumInput } from "@/components/ui/NumInput";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { refreshFx } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import type { AdminDict } from "@/lib/admin-i18n";
import type { SiteSettings } from "@/lib/settings";
import { ShopSwitch } from "./ShopSwitch";
import { useLocale } from "next-intl";
import { btnPrimary, Card, Field, inputClass, textareaClass, Toggle } from "./ui";

function Section({ title, d, onSave, children }: { title: string; d: AdminDict; onSave: (f: FormData) => Promise<{ ok: boolean }>; children: React.ReactNode }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Card title={title}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            const r = await onSave(f);
            setMsg(r.ok ? d.common.saved : d.common.error);
            router.refresh();
          });
        }}
        className="space-y-5"
      >
        {children}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className={btnPrimary}>{pending ? d.common.saving : d.common.save}</button>
          {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
        </div>
      </form>
    </Card>
  );
}

export function SettingsForms({ s, d }: { s: SiteSettings; d: AdminDict }) {
  const t = d.settings;
  const num = (f: FormData, k: string) => Number(f.get(k) ?? 0) || 0;
  const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
  const loc = useLocale();
  const lang = (loc in LEGAL ? loc : "en") as keyof typeof LEGAL;
  return (
    <div className="-mb-4 gap-4 xl:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
      <Card title={t.shop}>
        <ShopSwitch initial={s.shopEnabled} labels={{ on: d.overview.shopOn, off: d.overview.shopOff, action: t.shopToggle }} />
        <p className="mt-3 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.shopHelp}</p>
      </Card>

      <Section title={t.announcement} d={d} onSave={(f) => setSetting("announcement", { enabled: f.get("enabled") === "on", en: txt(f, "en"), pl: txt(f, "pl"), it: txt(f, "it") })}>
        <Toggle name="enabled" defaultChecked={s.announcement.enabled} label={t.announcementEnabled} />
        {(["it", "en", "pl"] as const).map((l) => (
          <Field key={l} label={l.toUpperCase()}><input name={l} defaultValue={s.announcement[l] ?? ""} maxLength={160} className={inputClass} /></Field>
        ))}
      </Section>

      <Section title={t.shipping} d={d} onSave={(f) => setSetting("shipping", { pl: num(f, "pl"), eu: num(f, "eu"), free_over: num(f, "free_over") })}>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t.shippingPl}><input name="pl" type="number" min={0} defaultValue={s.shipping.pl} className={inputClass} /></Field>
          <Field label={t.shippingEu}><input name="eu" type="number" min={0} defaultValue={s.shipping.eu} className={inputClass} /></Field>
          <Field label={t.freeOver}><input name="free_over" type="number" min={0} defaultValue={s.shipping.free_over} className={inputClass} /></Field>
        </div>
      </Section>

      <Section
        title={t.prices}
        d={d}
        onSave={(f) => setSetting("reading_prices", Object.fromEntries((["matrix", "astral", "numerology", "complete"] as const).map((k) => { const fix = num(f, `${k}-EURfix`); return [k, { PLN: num(f, `${k}-PLN`), EUR: fix > 0 ? fix : Math.round(num(f, `${k}-PLN`) / s.fx.eur_pln), EURfix: fix > 0 ? fix : null }]; })))}
      >
        {(["matrix", "astral", "numerology", "complete"] as const).map((k) => (
          <div key={k} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_130px_150px]">
            <p className="col-span-2 pb-0 text-sm sm:col-span-1 sm:pb-2.5">{d.readings.kinds[k]}</p>
            <Field label="PLN"><input name={`${k}-PLN`} type="number" min={0} defaultValue={s.readingPrices[k].PLN} className={inputClass} /></Field>
            <Field label={t.eurOpt}><input name={`${k}-EURfix`} type="number" min={0} step="0.01" defaultValue={s.readingPrices[k].EURfix ?? ""} placeholder={`≈ ${Math.round(s.readingPrices[k].PLN / s.fx.eur_pln)}`} className={inputClass} /></Field>
          </div>
        ))}
        <p className="text-xs text-black/55 dark:text-white/55">{t.eurOptNote}</p>
      </Section>

      <FxSection s={s} d={d} />

      <Section title={t.payment} d={d} onSave={(f) => setSetting("payment", { iban: txt(f, "iban"), holder: txt(f, "holder"), blik_phone: txt(f, "blik_phone"), note: txt(f, "note") })}>
        <Field label={t.iban}><input name="iban" defaultValue={s.payment.iban} className={`${inputClass} font-mono`} /></Field>
        <Field label={t.holder}><input name="holder" defaultValue={s.payment.holder} className={inputClass} /></Field>
        <Field label={t.blik}><input name="blik_phone" defaultValue={s.payment.blik_phone} className={inputClass} /></Field>
        <Field label={t.paymentNote}><textarea name="note" rows={2} defaultValue={s.payment.note} className={textareaClass} /></Field>
      </Section>

      <Section
        title={t.contact}
        d={d}
        onSave={(f) => setSetting("contact", { ...Object.fromEntries(["email", "phone", "address", "instagram", "pinterest", "tiktok", "facebook", "company", "nip", "regon"].map((k) => [k, txt(f, k)])), legal_visible: f.get("legal_visible") === "on" })}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label={d.common.email}><input name="email" type="email" defaultValue={s.contact.email} className={inputClass} /></Field>
          <Field label={t.phone}><input name="phone" defaultValue={s.contact.phone} className={inputClass} /></Field>
          <Field label={t.address} className="md:col-span-2"><input name="address" defaultValue={s.contact.address} className={inputClass} /></Field>
          {(["instagram", "pinterest", "tiktok", "facebook"] as const).map((k) => (
            <Field key={k} label={k}><input name={k} type="url" placeholder="https://" defaultValue={s.contact[k]} className={inputClass} /></Field>
          ))}
          <Field label={LEGAL[lang].company}><input name="company" defaultValue={s.contact.company ?? "House of Venus"} className={inputClass} /></Field>
          <Field label={LEGAL[lang].nip}><input name="nip" defaultValue={s.contact.nip ?? ""} placeholder="PL0000000000" className={inputClass} /></Field>
          <Field label="REGON"><input name="regon" defaultValue={s.contact.regon ?? ""} className={inputClass} /></Field>
          <label className="flex items-center gap-3 self-end pb-2 text-sm">
            <input type="checkbox" name="legal_visible" defaultChecked={s.contact.legal_visible !== false} className="h-5 w-5 accent-[#B08D57]" /> {LEGAL[lang].show}
          </label>
        </div>
      </Section>

      <AwayCard initial={s.away} ai />
      <ChatHelpCard initial={s.chatHelp} ai />
    </div>
  );
}

function FxSection({ s, d }: { s: SiteSettings; d: AdminDict }) {
  const t = d.settings;
  const [mode, setMode] = useState(s.fx.mode);
  const [rate, setRate] = useState(String(s.fx.eur_pln));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Card title={t.fx}>
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-4xl">1 € = {Number(rate).toFixed(4)} zł</p>
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">{s.fx.source}{s.fx.updated_at ? ` · ${new Date(s.fx.updated_at).toLocaleString()}` : ""}</p>
          </div>
          <button
            type="button"
            disabled={pending || mode !== "auto"}
            className={btnPrimary}
            onClick={() => start(async () => {
              const r = await refreshFx();
              if (r.ok && r.rate) setRate(String(r.rate));
              setMsg(r.ok ? d.common.saved : d.common.error);
              router.refresh();
            })}
          >
            {t.fxRefresh}
          </button>
        </div>
        <div className="flex gap-2">
          {(["auto", "manual"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full border px-3 py-1.5 text-xs ${mode === m ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15"}`}>
              {m === "auto" ? t.fxAuto : t.fxManual}
            </button>
          ))}
        </div>
        {mode === "manual" && (
          <Field label={t.fxRate}><NumInput type="number" step="0.0001" min={3} max={7} value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} /></Field>
        )}
        <p className="text-xs leading-relaxed text-black/50 dark:text-white/50">{t.fxHelp}</p>
        <button
          type="button"
          disabled={pending}
          className={btnPrimary}
          onClick={() => start(async () => {
            const r = await setSetting("fx", { mode, eur_pln: Number(rate) || s.fx.eur_pln, source: mode === "auto" ? s.fx.source : "manual", updated_at: new Date().toISOString() });
            if (r.ok && mode === "auto") await refreshFx();
            setMsg(r.ok ? d.common.saved : d.common.error);
            router.refresh();
          })}
        >
          {pending ? d.common.saving : d.common.save}
        </button>
        {msg && <p className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
      </div>
    </Card>
  );
}

const LEGAL = {
  pl: { company: "Nazwa firmy", nip: "NIP", show: "Pokaż dane firmy w stopce" },
  en: { company: "Company name", nip: "VAT number (NIP)", show: "Show company details in the footer" },
  it: { company: "Ragione sociale", nip: "Partita IVA (NIP)", show: "Mostra i dati aziendali nel footer" },
} as const;
