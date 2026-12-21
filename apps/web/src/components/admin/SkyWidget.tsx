"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SITE_URL } from "@/lib/site-url";

/** Admin › E-mails › Newsletter: the «Today's sky» picture (/api/sky/card) and the HTML to paste into a campaign. */
export function SkyWidget() {
  const t = useTranslations("SkyCard");
  const loc = useLocale();
  const [l, setL] = useState(["pl", "en", "it"].includes(loc) ? loc : "pl");
  const [ok, setOk] = useState(false);
  const src = `${SITE_URL}/api/sky/card?l=${l}`;
  const html = `<a href="${SITE_URL}/${l}/astrology" style="display:block;text-decoration:none"><img src="${src}" width="600" alt="${t("title")}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:16px"></a>`;
  return (
    <div className="mt-6 rounded-2xl border border-black/10 p-4 dark:border-white/10">
      <p className="text-sm font-medium">{t("widget")}</p>
      <p className="mt-1 text-xs text-black/55 dark:text-white/55">{t("widgetLead")}</p>
      <div className="mt-3 flex gap-1.5">{["pl", "en", "it"].map((x) => <button key={x} type="button" onClick={() => setL(x)} className={`h-8 rounded-full border px-3 font-mono text-xs uppercase ${l === x ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15"}`}>{x}</button>)}</div>
      <img src={`/api/sky/card?l=${l}`} alt={t("title")} className="mt-3 w-full max-w-[600px] rounded-xl" />
      <textarea readOnly value={html} rows={3} className="mt-3 w-full rounded-xl border border-black/10 bg-transparent p-2 font-mono text-[11px] dark:border-white/15" />
      <button type="button" onClick={() => { void navigator.clipboard.writeText(html).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); }); }} className="mt-2 h-9 rounded-full bg-[#0C0B0D] px-4 text-xs text-white">{ok ? `✓ ${t("copied")}` : t("copy")}</button>
    </div>
  );
}
