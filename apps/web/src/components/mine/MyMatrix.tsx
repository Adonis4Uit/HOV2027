"use client";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { MatrixPanel } from "@/components/matrix/MatrixPanel";
import { SideProvider, SideSwitch, useSide } from "@/components/matrix/Side";
import { SheetBand } from "@/components/sheet/SheetBand";
import { Link } from "@/i18n/navigation";
import type { Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { destinyMatrix } from "@/lib/numerology";
import type { SheetRooms } from "@/lib/sheet";
import { GOLD_BTN } from "./kit";

type Props = { rooms: SheetRooms; matrix: boolean; numbers: boolean; gates?: Record<string, Gate>; app?: boolean };
/** N92: the Matrix and the numbers of the astral profile, each for life and for clothes, already worked out. Account and HOV APP. */
export function MyMatrix(p: Props) {
  const t = useTranslations("Side.mine"), birth = useBirth(), { profile } = useAuth(), tabs = (["matrix", "number"] as const).filter((k) => (k === "matrix" ? p.matrix : p.numbers)), [tab, setTab] = useState<"matrix" | "number">(tabs[0] ?? "matrix"), { app } = p;
  if (!birth.ready) return <div role="status" className="h-72 animate-pulse rounded-[24px] bg-current/5" />;
  if (!birth.date) return (
    <div className={cn("rounded-[24px] border p-7 sm:p-10", app ? "border-white/15" : "border-hairline")}>
      <h2 className="font-display text-[1.9rem] leading-tight">{t("none")}</h2><p className={cn("mt-3 max-w-xl text-[17px] leading-relaxed", app ? "opacity-80" : "text-muted")}>{t("noneText")}</p>
      <Link href={app ? "/hovapp/me" : "/account/profile"} className={cn(GOLD_BTN, "mt-7")}>{t("noneBtn")}</Link>
    </div>
  );
  return (
    <div>
      {tabs.length > 1 && <div role="tablist" className={cn("mb-9 flex gap-7 border-b", app ? "border-white/15" : "border-hairline")}>{tabs.map((k) => <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("-mb-px min-h-12 border-b-2 pb-2 font-display text-[1.35rem] leading-tight transition-colors", tab === k ? "border-[#C9A46A]" : "border-transparent opacity-65 hover:opacity-100")}>{t(k)}</button>)}</div>}
      <SideProvider key={tab} wear={p.rooms[tab].couture.points}><Body {...p} about={tab} date={birth.date} name={profile?.full_name ?? ""} /></SideProvider>
    </div>
  );
}

function Body({ about, date, name, rooms, gates, app, matrix }: Props & { about: "matrix" | "number"; date: string; name: string }) {
  const t = useTranslations("Side.mine"), { side, set, wear } = useSide(), couture = side === "couture", cfg = rooms[about][side], who = useMemo(() => ({ date, name: about === "number" ? name : "" }), [date, name, about]), m = useMemo(() => destinyMatrix(date), [date]);
  const page = app ? "/hovapp/oracle" : about === "matrix" ? "/matrix#calc" : "/numerology#numbers";
  return (
    <div className="space-y-12">
      {about === "matrix" && matrix ? <MatrixPanel date={date} m={m} app={app} print={false} /> : <SideSwitch app={app} />}
      {cfg.on && <SheetBand key={side} about={about} couture={couture} who={who} cfg={cfg} other={rooms[about][couture ? "classic" : "couture"].on} gates={gates} app={app} onFlip={wear ? () => set(couture ? "classic" : "couture") : undefined} fold={about === "matrix"} className="-mx-2 sm:mx-0" />}
      <p className="text-center"><Link href={page} className="inline-flex min-h-12 items-center text-[16.5px] underline underline-offset-[6px] hover:text-[#B08D57]">{t("full")}</Link></p>
    </div>
  );
}
