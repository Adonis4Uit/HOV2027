import Image from "next/image";
import { EmblemFace } from "@/components/ui/Face";
import { cn } from "@/lib/cn";
import { parseFace, safeFace } from "@/lib/face";
import { atTable, bioOf, titlesOf, type StaffCard } from "@/lib/staff";

type C = Pick<StaffCard, "name" | "photo" | "titles" | "bio"> & Partial<StaffCard>;
/** The face of a person of the team: her photo, else her profile picture (a photo or the emblem of a sign), else her initial. */
export function StaffFace({ c, className }: { c: Pick<C, "name" | "photo" | "face">; className?: string }) {
  const own = safeFace(c.photo) ? c.photo : null, pic = c.photo && !parseFace(own) ? c.photo : null, emblem = parseFace(own) ?? (pic ? null : parseFace(safeFace(c.face))), src = pic ?? (emblem ? null : safeFace(c.face));
  return <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#4A1733] font-display text-[1.6rem] text-[#E8C27A]", className)}>{emblem ? <EmblemFace {...emblem} /> : src ? <Image src={src} alt="" fill sizes="160px" className="object-cover" unoptimized /> : (c.name || "V").charAt(0).toUpperCase()}</span>;
}
const NOW = { pl: "Teraz przy stole", en: "At the table now", it: "Adesso al tavolo" };
/** Her card on the site: next to a reading she wrote, on the page of the readings and at the live table. */
export function StaffPanel({ c, lang, className, children }: { c: C; lang: string; className?: string; children?: React.ReactNode }) {
  const titles = titlesOf(c, lang), bio = bioOf(c, lang);
  return (
    <div className={cn("rounded-[24px] border border-current/15 p-6", className)}>
      <div className="flex items-center gap-4"><StaffFace c={c} className="h-[4.5rem] w-[4.5rem]" /><div className="min-w-0"><p className="font-display text-[1.45rem] leading-tight">{c.name || "House of Venus"}</p>{!!titles.length && <p className="mt-1 text-[15px] leading-snug opacity-75">{titles.join(" · ")}</p>}{atTable(c) && <p className="mt-1.5 flex items-center gap-2 text-[15px]"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#4CA877]" />{NOW[lang as "pl"] ?? NOW.en}</p>}</div></div>
      {bio && <p className="mt-4 text-[16px] leading-relaxed whitespace-pre-line opacity-90">{bio}</p>}
      {children}
    </div>
  );
}
