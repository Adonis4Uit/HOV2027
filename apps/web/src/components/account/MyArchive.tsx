"use client";
// H43 (switch «myArchive»): reports, readings, certificates and notes, all together in one folder to keep.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useCardName } from "@/components/mine/kit";
import { mediaPic } from "@/lib/tile-pics";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { ARCHIVE_PARTS, archiveList, type ArchivePart, type ArchiveTexts, archiveZip } from "@/lib/my-archive";
import { useFound } from "@/lib/my-found";
import { saveBlob } from "@/lib/pdf/download";
import { track } from "@/lib/track";

type Docs = Awaited<ReturnType<typeof archiveList>>;
export function MyArchive({ app, className }: { app?: boolean; className?: string }) {
  const t = useTranslations("MyArchive"), tf = useTranslations("FoundAll.k"), tk = useTranslations("Readings.kinds"), loc = useLocale(), on = useFeature("myArchive"), { media } = useSiteUi(), { user } = useAuth(), { list } = useFound(), { name, load } = useCardName(), [docs, setDocs] = useState<Docs | null>(null), [pick, setPick] = useState<ArchivePart[]>(ARCHIVE_PARTS), [n, setN] = useState<number | null>(null), [msg, setMsg] = useState<{ ok: boolean; s: string } | null>(null), stop = useRef(false), uid = user?.id;
  const L = (k: "date" | "fabric" | "era" | "origin" | "condition" | "measures" | "link") => t(`cert.${k}`), texts: ArchiveTexts = { folder: { reports: t("p.reports"), readings: t("p.readings"), certs: t("p.certs"), notes: t("p.notes") }, kicker: "House of Venus", reading: (k) => (tk.has(`${k}.title` as "matrix.title") ? tk(`${k}.title` as "matrix.title") : t("p.readings")), cert: t("cert.title"), certLines: { date: L("date"), fabric: L("fabric"), era: L("era"), origin: L("origin"), condition: L("condition"), measures: L("measures"), link: L("link") }, notes: t("p.notes"), kind: (k) => tf(k), cards: (x) => (x.cards ?? []).map(name).join(" · "), site: "https://houseofvenus.pl" };
  useEffect(() => { if (!on || !uid || !list) return; let off = false; if (list.some((x) => x.cards?.some((c) => c.n > 22))) void load(); void archiveList(uid, loc, list, texts).then((d) => { if (!off) setDocs(d); }).catch(() => { if (!off) setDocs([]); }); return () => { off = true; }; }, [on, uid, list, loc]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { stop.current = true; }, []);
  if (!on || !uid) return null;
  const count = (p: ArchivePart) => docs?.filter((d) => d.part === p).length ?? 0, mine = (docs ?? []).filter((d) => pick.includes(d.part)), line = app ? "border-white/15" : "border-hairline", pic = mediaPic(media, "tile.archive");
  const go = async () => {
    stop.current = false; setMsg(null); setN(0);
    try {
      const fresh = await archiveList(uid, loc, list ?? [], texts), r = await archiveZip(fresh.filter((d) => pick.includes(d.part)), texts, loc, setN, () => stop.current);
      if (r?.zip.size) { saveBlob(r.zip, `house-of-venus-${new Date().toISOString().slice(0, 10)}.zip`); track("account.archive"); setMsg({ ok: true, s: r.bad ? t("part", { n: r.bad }) : t("done") }); } else if (r) setMsg({ ok: false, s: t("bad") });
    } catch { setMsg({ ok: false, s: t("bad") }); } finally { setN(null); }
  };
  return (
    <section aria-labelledby="my-archive" className={cn("overflow-hidden rounded-[26px] border md:grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]", line, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pic && <img src={pic} alt="" loading="lazy" className="aspect-[16/9] h-full w-full object-cover md:aspect-auto" />}
      <div className="p-6 sm:p-8">
        <h2 id="my-archive" className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight">{t("title")}</h2>
        <p className="mt-2.5 max-w-xl text-[17px] leading-relaxed opacity-85">{t("lead")}</p>
        {!docs ? <p role="status" className="mt-6 text-[16px] opacity-65">{t("look")}</p> : !docs.length ? <p className="mt-6 text-[16.5px]">{t("empty")}</p> : (
          <>
            <div role="group" aria-label={t("what")} className="mt-6 flex flex-wrap gap-2.5">{ARCHIVE_PARTS.map((p) => { const c = count(p), sel = pick.includes(p) && c > 0; return <button key={p} type="button" disabled={!c || n !== null} aria-pressed={sel} onClick={() => setPick(pick.includes(p) ? pick.filter((x) => x !== p) : [...pick, p])} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-5 text-[16px] transition-colors disabled:opacity-40", sel ? "border-gold bg-gold/15" : line)}><Icon name={sel ? "check" : "plus"} className="h-4 w-4 text-gold" />{t(`p.${p}`)}{p !== "notes" && <span className="tabular-nums opacity-60">{c}</span>}</button>; })}</div>
            {n === null ? <button type="button" disabled={!mine.length} onClick={() => void go()} className="mt-6 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-50"><Icon name="upload" className="h-4.5 w-4.5 rotate-180" />{t("go")}</button> : (
              <div className="mt-6 max-w-md"><p role="status" className="text-[16.5px]">{t("making", { n: Math.min(n + 1, mine.length), all: mine.length })}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-current/10"><div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(n / Math.max(1, mine.length)) * 100}%` }} /></div><button type="button" onClick={() => { stop.current = true; }} className="mt-2 min-h-11 text-[16px] underline underline-offset-[6px]">{t("stop")}</button></div>
            )}
          </>
        )}
        {msg && <p role={msg.ok ? "status" : "alert"} className="mt-4 text-[16px] leading-relaxed">{msg.s}</p>}
      </div>
    </section>
  );
}
