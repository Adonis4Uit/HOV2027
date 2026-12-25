"use client";
/** B29 · My addresses: homes, offices, friends and pick-up points. The favourite is the first one at the checkout. */
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { type Address, addressLine, addressReady, cleanAddress, MAX_ADDRESSES, NET_INFO, POINT_NETS, type PointNet } from "@/lib/my-addresses";
import { type Item, newRef, useItems } from "@/lib/my-items";
import { track } from "@/lib/track";

const FIELD = "mt-1.5 h-12 w-full rounded-xl border border-current/25 bg-transparent px-3.5 text-[16px] outline-none focus:border-gold [&>option]:text-black";
const PILL = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-current/25 px-5 text-center text-[15px] leading-tight transition-colors hover:border-gold disabled:opacity-45";
const GOLD = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-7 text-center text-[16px] text-[#17120F] transition-transform active:scale-95 disabled:opacity-45";

export function Addresses({ start }: { /** The address of the profile: proposed when there is none. */ start?: Record<string, string> }) {
  const t = useTranslations("Addresses"), tc = useTranslations("Checkout.fields"), tm = useTranslations("Mine"), { items, put, drop } = useItems<Address>("address");
  const [edit, setEdit] = useState<{ ref: string; a: Address; fresh: boolean } | null>(null), [msg, setMsg] = useState(""), [sure, setSure] = useState("");
  if (!items) return <div className="h-48 animate-pulse rounded-3xl bg-current/5" aria-hidden />;
  const list = [...items].sort((a, b) => Number(!!b.data.fav) - Number(!!a.data.fav));
  const open = (kind: Address["t"]) => { setMsg(""); setEdit({ ref: newRef(), fresh: true, a: { l: "", t: kind, name: start?.name, phone: start?.phone, ...(kind === "point" ? { net: "InPost" } : { country: "Polska", ...(items.length ? {} : { line1: start?.line1, line2: start?.line2, city: start?.city, postcode: start?.postcode, country: start?.country || "Polska" }) }) } }); };
  const favourite = async (it: Item<Address>) => { for (const o of items) if (o.data.fav && o.ref !== it.ref) await put(o.ref, { ...o.data, fav: false }); await put(it.ref, { ...it.data, fav: true }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!edit) return;
    const a = cleanAddress({ ...edit.a, fav: edit.a.fav || (edit.fresh && !items.length) });
    if (!addressReady(a)) return setMsg(t("need"));
    if (!a.l) a.l = a.t === "point" ? addressLine(a) : a.city!;
    if (!(await put(edit.ref, a))) return setMsg(tm("failed"));
    if (edit.fresh) track(`address.add.${a.t}`);
    setEdit(null); setMsg("");
  };
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setEdit((x) => x && { ...x, a: { ...x.a, [k]: e.target.value } });
  const input = (k: "l" | "name" | "phone" | "line1" | "line2" | "city" | "postcode" | "country" | "code", label: string, more?: React.InputHTMLAttributes<HTMLInputElement>, wide?: boolean) => <label className={cn("text-[15px]", wide && "sm:col-span-2")}>{label}<input value={edit?.a[k] ?? ""} onChange={set(k)} maxLength={k === "l" ? 40 : 160} className={FIELD} {...more} /></label>;
  const info = edit?.a.t === "point" ? NET_INFO[(edit.a.net as PointNet) in NET_INFO ? (edit.a.net as PointNet) : "other"] : null;
  return (
    <div>
      {!edit && <div className="flex flex-wrap gap-3">
        <button type="button" disabled={items.length >= MAX_ADDRESSES} onClick={() => open("home")} className={GOLD}><Icon name="plus" className="h-4 w-4" />{t("add")}</button>
        <button type="button" disabled={items.length >= MAX_ADDRESSES} onClick={() => open("point")} className={cn(PILL, "min-h-12")}><Icon name="truck" className="h-4 w-4 text-gold" />{t("addPoint")}</button>
      </div>}
      {items.length >= MAX_ADDRESSES && !edit && <p className="mt-3 text-[15px] opacity-75">{t("max")}</p>}
      {edit && (
        <form onSubmit={save} className="rounded-[26px] border border-gold/50 p-5 sm:p-7">
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.4rem)] leading-tight">{edit.fresh ? t(edit.a.t === "point" ? "addPoint" : "add") : t("editT")}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {input("l", t("label"), { placeholder: t("labelPh") }, true)}
            {edit.a.t === "point" && <>
              <label className="text-[15px]">{t("net")}<select value={edit.a.net} onChange={set("net")} className={FIELD}>{POINT_NETS.map((n) => <option key={n} value={n}>{n === "other" ? t("nets.other") : n}</option>)}</select></label>
              <div className="text-[15px]">{input("code", t("code"), { placeholder: t("codePh", { code: info!.code }), required: true, autoCapitalize: "characters" })}{info!.map && <a href={info!.map} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 underline decoration-[#C9A46A] underline-offset-[6px]">{t("find")} ↗</a>}</div>
            </>}
            {input("name", tc("name"), { autoComplete: "name" })}{input("phone", tc("phone"), { type: "tel", autoComplete: "tel" })}
            {edit.a.t === "home" && <>{input("line1", tc("line1"), { required: true, autoComplete: "address-line1" }, true)}{input("line2", tc("line2"), { autoComplete: "address-line2" }, true)}</>}
            {input("postcode", tc("postcode"), { required: edit.a.t === "home", autoComplete: "postal-code" })}{input("city", tc("city"), { required: true, autoComplete: "address-level2" })}
            {edit.a.t === "home" && input("country", tc("country"), { autoComplete: "country-name" }, true)}
            <label className="flex cursor-pointer items-start gap-3 text-[16px] sm:col-span-2"><input type="checkbox" checked={!!edit.a.gift} onChange={(e) => setEdit({ ...edit, a: { ...edit.a, gift: e.target.checked } })} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" /><span>{t("gift")}<span className="mt-0.5 block text-[15px] opacity-70">{t("giftX")}</span></span></label>
          </div>
          {msg && <p role="alert" className="mt-4 text-[15px] text-[#b3402e] dark:text-[#f0a08f]">{msg}</p>}
          <div className="mt-6 flex flex-wrap gap-3"><button type="submit" className={GOLD}>{t("save")}</button><button type="button" onClick={() => { setEdit(null); setMsg(""); }} className={cn(PILL, "min-h-12")}>{t("cancel")}</button></div>
        </form>
      )}
      {!list.length && !edit && <p className="mt-8 max-w-xl text-[17px] leading-relaxed opacity-75">{t("empty")}</p>}
      {!!list.length && (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {list.map((it) => {
            const a = it.data;
            return (
              <li key={it.ref} className={cn("flex flex-col rounded-[24px] border p-5", a.fav ? "border-gold/70 bg-gold/[0.06]" : "border-current/15")}>
                <div className="flex items-start gap-3"><Icon name={a.gift ? "gift" : a.t === "point" ? "truck" : "account"} className="mt-1 h-5 w-5 shrink-0 text-gold" /><p className="min-w-0 flex-1 font-display text-[1.5rem] leading-tight break-words">{a.l}</p>{a.fav && <span className="shrink-0 rounded-full border border-gold/60 px-3 py-1 text-[13px]">{t("fav")}</span>}</div>
                <p className="mt-3 text-[16px] leading-relaxed break-words opacity-80">{a.name && <>{a.name}<br /></>}{addressLine(a)}<br />{[a.postcode, a.city].filter(Boolean).join(" ")}{a.country && a.country !== "Polska" && <>, {a.country}</>}{a.phone && <><br />{a.phone}</>}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {!a.fav && <button type="button" onClick={() => void favourite(it)} className={PILL}><Icon name="heart" className="h-4 w-4 text-gold" />{t("makeFav")}</button>}
                  <button type="button" onClick={() => { setEdit({ ref: it.ref, a, fresh: false }); setMsg(""); }} className={PILL}>{t("edit")}</button>
                  <button type="button" onClick={() => { if (sure !== it.ref) return setSure(it.ref); setSure(""); void drop(it.ref); }} onBlur={() => setSure("")} className={cn(PILL, sure === it.ref && "border-[#b3402e] text-[#b3402e] dark:border-[#f0a08f] dark:text-[#f0a08f]")}>{sure === it.ref ? tm("sure") : tm("remove")}</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
