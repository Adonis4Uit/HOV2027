"use client";
/** C34 · Account › My drawer of colours: what she kept round the site, colours of her own, and the way to the pieces near them. */
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { colourRef, HEX, useMyColours } from "@/lib/my-colours";
import { Kept } from "./kit";

export function ColourDrawer({ app, shop }: { app?: boolean; /** The shop is open. */ shop: boolean }) {
  const t = useTranslations("ColourDrawer"), { items, put, drop, where, signed } = useMyColours(), id = useId(), ui = useSiteUi();
  const [hex, setHex] = useState("#7a1e4e"), [name, setName] = useState(""), [ed, setEd] = useState<string | null>(null);
  if (!items) return <div className="h-64 animate-pulse rounded-3xl bg-current/[0.05]" aria-busy />;
  const field = "mt-1.5 h-12 w-full rounded-xl border border-current/25 bg-transparent px-3.5 text-[16px] outline-none focus:border-gold";
  const venus = app ? "/hovapp/venus" : "/venus", scan = ui.sections?.scanner !== false;
  return (
    <div className="space-y-12">
      {items.length ? (
        <>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-4">
            {items.map(({ ref, data: c }) => (
              <li key={ref} className="hov-rise min-w-0">
                <span className="block h-32 rounded-2xl border border-current/10 sm:h-36" style={{ background: c.hex }} />
                {ed === ref ? (
                  <form className="mt-2.5" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("n") ?? "").trim(); void put(ref, { ...c, name: v || c.name }); setEd(null); }}>
                    <label className="sr-only" htmlFor={`${id}${ref}`}>{t("name")}</label>
                    <input id={`${id}${ref}`} name="n" autoFocus defaultValue={c.name} maxLength={60} className={field} />
                    <button type="submit" className="mt-1 inline-flex min-h-11 items-center text-[15.5px] underline underline-offset-[6px]">{t("save")}</button>
                  </form>
                ) : (
                  <>
                    <p className="mt-2.5 text-[17px] leading-tight break-words">{c.name || c.hex}</p>
                    {c.from && <p className="mt-0.5 text-[14.5px] leading-snug opacity-70">{t("from", { place: c.from })}</p>}
                    <p className="mt-1 flex flex-wrap gap-x-4 text-[15px]">
                      {shop && <Link href={`/shop?col=${c.hex.slice(1)}`} className="inline-flex min-h-11 items-center underline underline-offset-[5px]">{t("shop")}</Link>}
                      <button type="button" onClick={() => setEd(ref)} aria-label={`${t("rename")}: ${c.name}`} className="inline-flex min-h-11 min-w-8 items-center"><Icon name="edit" className="h-4 w-4" /></button>
                      <button type="button" onClick={() => void drop(ref)} aria-label={`${t("remove")}: ${c.name}`} className="inline-flex min-h-11 min-w-8 items-center"><Icon name="trash" className="h-4 w-4" /></button>
                    </p>
                  </>
                )}
              </li>
            ))}
          </ul>
          <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/colours" : "/account/colours"} />
        </>
      ) : (
        <EmptyBox icon="venus" title={t("empty")}>
          <p className="mx-auto max-w-md text-[16.5px] leading-relaxed opacity-80">{t("emptyX")}</p>
          <p className="mt-5 flex flex-wrap justify-center gap-x-7 gap-y-1 text-[16.5px]">
            <Link href={venus} className="inline-flex min-h-12 items-center underline underline-offset-[6px]">{t("toVenus")}</Link>
            {scan && <Link href={app ? "/hovapp/scanner" : "/scanner"} className="inline-flex min-h-12 items-center underline underline-offset-[6px]">{t("toScan")}</Link>}
          </p>
        </EmptyBox>
      )}
      <form className="border-t border-current/15 pt-8" onSubmit={(e) => { e.preventDefault(); if (!HEX.test(hex)) return; void put(colourRef(hex), { hex: colourRef(hex), name: name.trim() || hex }); setName(""); }}>
        <h2 className="font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight">{t("own")}</h2>
        <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed opacity-80">{t("ownX")}</p>
        <div className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-[auto_1fr_auto] sm:items-end">
          <label className="text-[15.5px]">{t("colour")}<input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="mt-1.5 block h-12 w-full cursor-pointer rounded-xl border border-current/25 bg-transparent p-1 sm:w-24" /></label>
          <label className="text-[15.5px]">{t("name")}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t("namePh")} className={field} /></label>
          <button type="submit" className="inline-flex h-12 items-center justify-center rounded-full bg-[#C9A46A] px-7 text-[16px] text-[#17120F]">{t("add")}</button>
        </div>
      </form>
    </div>
  );
}
