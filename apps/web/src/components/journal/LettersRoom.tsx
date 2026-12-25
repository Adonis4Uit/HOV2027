"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { LetterView } from "@/lib/reader-letters";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { SignGlyph } from "@/components/ui/SignGlyph";

type Piece = { id: string; title: string };
type Mine = { id: string; body: string; status: "new" | "published" | "hidden"; created_at: string };

/** One letter: large, like a page; in the language of the visitor, with the original one touch away. */
function Letter({ x, app, i }: { x: LetterView; app?: boolean; i: number }) {
  const t = useTranslations("ReaderLetters"), ts = useTranslations("Signs"), locale = useLocale(), [orig, setOrig] = useState(false);
  const other = x.locale !== locale && x.text !== x.body, text = orig ? x.body : x.text;
  return (
    <li id={x.id} className="scroll-mt-28 target:[&>article]:border-gold">
      <article className={cn("grid gap-6 rounded-[26px] border border-hairline bg-surface p-6 sm:p-10", x.photo && "lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-12")}>
        {x.photo && <div className={cn("relative aspect-[4/5] overflow-hidden rounded-[18px]", i % 2 === 1 && "lg:order-2")}><Image src={x.photo} alt="" fill sizes="(min-width: 1024px) 400px, 90vw" className="object-cover" /></div>}
        <div className="min-w-0 self-center">
          {x.title && <h2 className="font-display text-[clamp(2rem,5.4vw,3.2rem)] leading-[1.02] text-balance">{x.title}</h2>}
          <div className={cn("max-w-2xl space-y-4 text-[17px] leading-[1.75] whitespace-pre-line", x.title && "mt-5")} lang={orig ? x.locale : locale}>{text}</div>
          <p className="mt-6 flex items-center gap-2.5 font-display text-[1.45rem]">{x.sign && <SignGlyph sign={x.sign} className="h-6 w-6 text-gold" />}<span>{x.name || t("anon")}{x.sign && <span className="opacity-65">, {ts(x.sign)}</span>}</span></p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
            {other && <><span className="text-muted">{orig ? x.locale.toUpperCase() : t("translated")}</span><button type="button" onClick={() => setOrig(!orig)} className="min-h-11 underline decoration-gold underline-offset-4">{t(orig ? "back" : "original")}</button></>}
            {x.slug && <Link href={`/shop/${x.slug}`} className="inline-flex min-h-11 items-center underline decoration-gold underline-offset-4" target={app ? "_blank" : undefined}>{t("piece")}</Link>}
          </div>
          {x.reply && <div className="mt-6 max-w-2xl rounded-2xl rounded-tl-sm border border-gold/45 bg-gold/[0.08] px-5 py-4"><p className="text-[14px] opacity-75">{t("reply")}</p><p className="mt-1.5 text-[16px] leading-relaxed whitespace-pre-line">{x.reply}</p></div>}
        </div>
      </article>
    </li>
  );
}

/** /journal/letters (C36): the published letters and the sheet to write one. */
export function LettersRoom({ list, app }: { list: LetterView[]; app?: boolean }) {
  const t = useTranslations("ReaderLetters");
  return (
    <>
      {list.length ? (
        <>
          <ul className="space-y-6 md:space-y-10">{list.map((x, i) => <Letter key={x.id} x={x} i={i} app={app} />)}</ul>
          <div className="h-16 md:h-24" />
        </>
      ) : <div className="mb-12 max-w-2xl"><p className="font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-[1.05]">{t("none")}</p><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("noneX")}</p></div>}
      <LetterForm app={app} />
    </>
  );
}

const box = "mt-2 block w-full rounded-xl border border-hairline bg-transparent px-4 text-[16px] outline-none focus:border-gold";

function LetterForm({ app }: { app?: boolean }) {
  const t = useTranslations("ReaderLetters"), ts = useTranslations("Signs"), locale = useLocale(), { user, profile, loading } = useAuth(), uid = user?.id;
  const [pieces, setPieces] = useState<Piece[]>([]), [mine, setMine] = useState<Mine[]>([]), [piece, setPiece] = useState(""), [body, setBody] = useState(""), [name, setName] = useState<string | null>(null), [sign, setSign] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ path: string; url: string } | null>(null), [ok, setOk] = useState(false), [busy, setBusy] = useState(""), [msg, setMsg] = useState<"" | "short" | "many" | "error" | "photoErr">(""), [sent, setSent] = useState(false), [sure, setSure] = useState("");
  const first = (profile?.full_name ?? "").trim().split(/\s+/)[0] ?? "", nm = name ?? first, sg = sign ?? profile?.sun_sign ?? "";
  const load = useCallback(async () => {
    if (!uid) return;
    const sb = supabaseBrowser();
    const [o, l] = await Promise.all([
      sb.from("orders").select("order_items(slug, title)").eq("user_id", uid).in("status", ["paid", "shipped", "delivered"] as never).order("created_at", { ascending: false }).limit(60),
      sb.from("reader_letters" as never).select("id, body, status, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(20),
    ]);
    setMine((l.data ?? []) as unknown as Mine[]);
    const got = new Map<string, string>();
    for (const x of (o.data ?? []) as unknown as { order_items: { slug: string | null; title: string }[] }[]) for (const i of x.order_items) if (i.slug) got.set(i.slug, i.title);
    if (!got.size) return;
    const p = await sb.from("products").select("id, slug").in("slug", [...got.keys()]);
    setPieces(((p.data ?? []) as { id: string; slug: string }[]).map((x) => ({ id: x.id, title: got.get(x.slug)! })));
  }, [uid]);
  useEffect(() => { void load(); }, [load]);

  const shell = "rounded-[26px] border border-gold/40 bg-gold/[0.06] p-6 sm:p-10";
  const head = <><h2 className="font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.02] text-balance">{t("formT")}</h2><p className="mt-3 max-w-xl text-[16px] leading-relaxed opacity-80">{t("formX")}</p></>;
  if (!user) return (
    <section id="write" className={cn(shell, "scroll-mt-28")}>{head}
      {!loading && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"><p className="text-[16px]">{t("signIn")}</p><Link href={app ? appSignIn("/hovapp/letters", "login") : "/login?next=/journal/letters"} className="inline-flex min-h-12 items-center rounded-full bg-ink px-7 text-[15px] text-bg">{t("login")}</Link></div>}
    </section>
  );
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy("photo"); setMsg("");
    try {
      const { shrinkImage } = await import("@/lib/shrink-image"), small = await shrinkImage(f, 1600, 0.86), sb = supabaseBrowser();
      const path = `reviews/${user.id}/letter-${Date.now()}.${small.type === "image/webp" ? "webp" : small.type === "image/png" ? "png" : "jpg"}`;
      const r = await sb.storage.from("media").upload(path, small, { contentType: small.type || "image/jpeg" });
      if (r.error) throw r.error;
      setPhoto({ path, url: sb.storage.from("media").getPublicUrl(path).data.publicUrl });
    } catch { setMsg("photoErr"); }
    setBusy("");
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 40) return setMsg("short");
    setBusy("send"); setMsg("");
    const { error } = await supabaseBrowser().rpc("send_reader_letter" as never, { p_body: body.trim(), p_name: nm.trim(), p_sign: sg || null, p_locale: locale, p_photo: photo?.path ?? null, p_product: piece || null } as never);
    setBusy("");
    if (error) return setMsg(error.message.includes("too_many") ? "many" : error.message.includes("too_short") ? "short" : "error");
    setSent(true); setBody(""); setPhoto(null); setOk(false); setPiece(""); void load();
  };
  const drop = async (id: string) => { if (sure !== id) return setSure(id); setSure(""); const { error } = await supabaseBrowser().from("reader_letters" as never).delete().eq("id", id); if (!error) setMine((m) => m.filter((x) => x.id !== id)); };
  return (
    <section id="write" className={cn(shell, "scroll-mt-28")}>
      {sent ? <div role="status"><p className="font-display text-[clamp(2.1rem,6vw,3.4rem)] leading-[1.02]">{t("sentT")}</p><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("sentX")}</p></div> : <>{head}
        <form onSubmit={send} className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <label className="block text-[15px]">{t("yours")}<textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={11} placeholder={t("ph")} className={cn(box, "py-3 leading-relaxed")} /></label>
          <div className="space-y-5">
            {pieces.length > 0 && <label className="block text-[15px]">{t("which")}<select value={piece} onChange={(e) => setPiece(e.target.value)} className={cn(box, "h-12 [&>option]:text-black")}><option value="">{t("noPiece")}</option>{pieces.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>}
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[15px]">{t("name")}<input value={nm} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("namePh")} className={cn(box, "h-12")} /></label>
              <label className="block text-[15px]">{t("sign")}<select value={sg} onChange={(e) => setSign(e.target.value)} className={cn(box, "h-12 [&>option]:text-black")}><option value="">{t("noSign")}</option>{SIGNS.map((s: Sign) => <option key={s} value={s}>{ts(s)}</option>)}</select></label>
            </div>
            <div>
              <p className="text-[15px]">{t("photo")}</p>
              {photo ? <div className="mt-2 flex items-center gap-4"><Image src={photo.url} alt="" width={96} height={120} className="h-[120px] w-24 rounded-xl object-cover" /><button type="button" onClick={() => setPhoto(null)} className="min-h-11 text-[15px] underline underline-offset-4">{t("noPhoto")}</button></div> : <div className="mt-2 flex flex-wrap gap-2"><PhotoButtons busy={busy === "photo" && t("busy")} onFiles={(f) => void upload(f[0])} /></div>}
              <p className="mt-2 text-[14px] leading-relaxed opacity-70">{t("photoX")}</p>
            </div>
          </div>
          <div className="lg:col-span-2">
            <label className="flex max-w-3xl items-start gap-3 text-[15px] leading-relaxed"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#6E2340]" />{t("ok")}</label>
            <button type="submit" disabled={!ok || !!busy} className="mt-6 min-h-12 rounded-full bg-ink px-8 text-[16px] text-bg transition-opacity disabled:opacity-40">{t(busy === "send" ? "busy" : "send")}</button>
            {msg && <p role="alert" className="mt-4 text-[15px] text-plum dark:text-gold">{t(msg)}</p>}
          </div>
        </form></>}
      {mine.length > 0 && <div className="mt-10 border-t border-current/15 pt-6"><h3 className="font-display text-2xl">{t("mine")}</h3><ul className="mt-3 divide-y divide-current/10">{mine.map((m) => <li key={m.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3 text-[15px]"><span className="min-w-[12rem] flex-1 truncate">{m.body}</span><span className="opacity-70">{t(`st.${m.status}`)}</span><button type="button" onClick={() => void drop(m.id)} className="min-h-11 underline underline-offset-4">{t(sure === m.id ? "delSure" : "del")}</button></li>)}</ul></div>}
    </section>
  );
}
