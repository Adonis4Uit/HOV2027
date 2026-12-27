import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ROOM_BTN } from "@/components/tarot-room/room-btn";
import { StaffFace } from "@/components/team/Staff";
import { Link } from "@/i18n/navigation";
import { livePriceOf, staffCards } from "@/lib/live-server";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { TablePrice } from "./TablePrice";

/** The live table in relief at the top of the tarot pages (owner, 27/12/2026): who reads, what it costs, the door. Closed with the switch «liveTable». */
export async function LiveDoor({ app }: { app?: boolean }) {
  const [s, t, team, media] = await Promise.all([getSettings(app ? "app-tarot" : "tarot"), getTranslations("LiveTable.door"), staffCards(), getUiMedia()]), who = team.filter((c) => c.live).slice(0, 3);
  if (s.features.liveTable === false || s.features.liveDoor === false) return null;
  return (
    <section aria-labelledby="live-door" className="relative isolate overflow-hidden rounded-[28px] bg-[#170b14] text-[#F3E9DD] shadow-[0_40px_90px_-45px_rgba(60,15,40,.9)] ring-1 ring-[#C9A46A]/45">
      <div className="hov-desk-pic relative h-52 sm:h-64 md:absolute md:inset-0 md:h-auto"><Image src={media["desk.door"]!} alt="" fill sizes="(min-width: 1440px) 1360px, 100vw" className="hov-desk-zoom object-cover object-[78%_55%]" /></div>
      <div aria-hidden className="absolute inset-0 -z-0 hidden bg-[linear-gradient(90deg,#170b14_12%,rgba(23,11,20,.82)_42%,rgba(23,11,20,0)_74%)] md:block" />
      <div className="relative -mt-14 p-6 pt-0 sm:p-9 sm:pt-0 md:mt-0 md:max-w-[62%] md:p-12 lg:max-w-[54%]">
        <h2 id="live-door" className="font-display text-[clamp(2.1rem,6vw,3.7rem)] leading-[1] text-balance">{t("t")}</h2>
        <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/88">{t("x")}</p>
        {who.length > 0 && <p className="mt-6 flex items-center gap-3 text-[16.5px]"><span className="flex -space-x-3">{who.map((c) => <StaffFace key={c.user_id} c={c} className="h-12 w-12 ring-2 ring-[#170b14]" />)}</span>{t("who", { n: who.map((c) => c.name).join(", ") })}</p>}
        <TablePrice price={livePriceOf(s)} short className="mt-6" />
        <Link href={app ? "/hovapp/live" : "/tarot/live"} className={`${ROOM_BTN} mt-7`}>{t("go")}</Link>
      </div>
    </section>
  );
}
