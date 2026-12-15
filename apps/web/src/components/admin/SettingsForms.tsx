"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import type { SiteSettings } from "@/lib/settings";
import { ShopSwitch } from "./ShopSwitch";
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
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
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
        onSave={(f) =>
          setSetting(
            "reading_prices",
            Object.fromEntries((["matrix", "astral", "numerology", "complete"] as const).map((k) => [k, { PLN: num(f, `${k}-PLN`), EUR: num(f, `${k}-EUR`) }])),
          )
        }
      >
        {(["matrix", "astral", "numerology", "complete"] as const).map((k) => (
          <div key={k} className="grid grid-cols-[1fr_110px_110px] items-end gap-3">
            <p className="pb-2.5 text-sm">{d.readings.kinds[k]}</p>
            <Field label="PLN"><input name={`${k}-PLN`} type="number" min={0} defaultValue={s.readingPrices[k].PLN} className={inputClass} /></Field>
            <Field label="EUR"><input name={`${k}-EUR`} type="number" min={0} defaultValue={s.readingPrices[k].EUR} className={inputClass} /></Field>
          </div>
        ))}
      </Section>

      <Section title={t.payment} d={d} onSave={(f) => setSetting("payment", { iban: txt(f, "iban"), holder: txt(f, "holder"), blik_phone: txt(f, "blik_phone"), note: txt(f, "note") })}>
        <Field label={t.iban}><input name="iban" defaultValue={s.payment.iban} className={`${inputClass} font-mono`} /></Field>
        <Field label={t.holder}><input name="holder" defaultValue={s.payment.holder} className={inputClass} /></Field>
        <Field label={t.blik}><input name="blik_phone" defaultValue={s.payment.blik_phone} className={inputClass} /></Field>
        <Field label={t.paymentNote}><textarea name="note" rows={2} defaultValue={s.payment.note} className={textareaClass} /></Field>
      </Section>

      <Section title={t.methods} d={d} onSave={(f) => setSetting("payment_methods", txt(f, "methods").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 16))}>
        <Field label={t.methods} help={t.methodsHelp}><textarea name="methods" rows={6} defaultValue={s.paymentMethods.join("\n")} className={textareaClass} /></Field>
      </Section>

      <Section
        title={t.contact}
        d={d}
        onSave={(f) => setSetting("contact", Object.fromEntries(["email", "phone", "address", "instagram", "pinterest", "tiktok", "facebook"].map((k) => [k, txt(f, k)])))}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label={d.common.email}><input name="email" type="email" defaultValue={s.contact.email} className={inputClass} /></Field>
          <Field label={t.phone}><input name="phone" defaultValue={s.contact.phone} className={inputClass} /></Field>
          <Field label={t.address} className="md:col-span-2"><input name="address" defaultValue={s.contact.address} className={inputClass} /></Field>
          {(["instagram", "pinterest", "tiktok", "facebook"] as const).map((k) => (
            <Field key={k} label={k}><input name={k} type="url" placeholder="https://" defaultValue={s.contact[k]} className={inputClass} /></Field>
          ))}
        </div>
      </Section>
    </div>
  );
}
