"use client";
/** HOV APP › Me › My account: the same rooms of the site's account, opened one at a time (N50: B29, B30, B31, B34, B44). */
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { useAppAccount } from "./useAppAccount";

const wait = () => <div className="h-40 animate-pulse rounded-3xl bg-white/5" aria-hidden />;
const PointGift = dynamic(() => import("@/components/mine/PointGift").then((m) => m.PointGift), { ssr: false, loading: wait });
const Returns = dynamic(() => import("@/components/account/Returns").then((m) => m.Returns), { ssr: false, loading: wait });
const Addresses = dynamic(() => import("@/components/mine/Addresses").then((m) => m.Addresses), { ssr: false, loading: wait });
const Devices = dynamic(() => import("@/components/mine/Devices").then((m) => m.Devices), { ssr: false, loading: wait });
const JoinAccounts = dynamic(() => import("@/components/mine/JoinAccounts").then((m) => m.JoinAccounts), { ssr: false, loading: wait });
const Trash = dynamic(() => import("@/components/mine/Trash").then((m) => m.Trash), { ssr: false, loading: wait });

const PrivacyCentre = dynamic(() => import("@/components/account/PrivacyCentre").then((m) => m.PrivacyCentre), { ssr: false, loading: wait });
const PauseMe = dynamic(() => import("@/components/mine/MondayAndPause").then((m) => m.PauseMe), { ssr: false, loading: wait });
const MondayChoice = dynamic(() => import("@/components/mine/MondayAndPause").then((m) => m.MondayChoice), { ssr: false, loading: wait });

function Room({ id, icon, title, lead, children }: { id: string; icon: IconName; title: string; lead?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDetailsElement>(null);
  // /hovapp/me#returns opens the room straight away (links in the notices).
  useEffect(() => { const go = () => { if (window.location.hash === `#my-${id}`) { if (box.current) box.current.open = true; setOpen(true); window.setTimeout(() => box.current?.scrollIntoView({ block: "start" }), 350); } }; go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); }, [id]);
  return (
    <details ref={box} id={`my-${id}`} onToggle={(e) => { if (e.currentTarget.open) setOpen(true); }} className="group scroll-mt-24">
      <summary className="flex min-h-15 cursor-pointer list-none items-center gap-4 px-5 py-4 text-[18px] leading-tight [&::-webkit-details-marker]:hidden"><Icon name={icon} className="h-5 w-5 shrink-0 text-[color:var(--app-gold)]" /><span className="min-w-0 flex-1">{title}</span><span aria-hidden className="transition-transform group-open:rotate-90">→</span></summary>
      {open && <div className="px-5 pb-7">{lead && <p className="mb-5 text-[16px] leading-relaxed text-[color:var(--app-ink)]/75">{lead}</p>}{children}</div>}
    </details>
  );
}

export function MyAccount({ contact }: { contact: { address: string; withdrawal: boolean } }) {
  const { user, profile } = useAuth(), { refresh } = useAppAccount(), t = useTranslations("HovApp.me");
  const tp = useTranslations("PointGift"), tr = useTranslations("PieceReturns"), ta = useTranslations("Addresses"), td = useTranslations("Devices"), tb = useTranslations("Trash"), tj = useTranslations("JoinAccounts"), tpv = useTranslations("Privacy"), priv = useFeature("privacyCentre");
  const gift = useFeature("pointGift"), back = useFeature("returnSteps"), book = useFeature("addressBook"), dev = useFeature("myDevices"), bin = useFeature("memberTrash"), join = useFeature("accountJoin"), pause = useFeature("pauseMe"), monday = useFeature("mondayLetter"), tpm = useTranslations("PauseMe"), tmo = useTranslations("MondayLetter");
  if (!user || !(gift || back || book || dev || bin || join || pause || monday || priv)) return null;
  return (
    <section id="account" className="scroll-mt-24">
      <h2 className="font-display text-3xl">{t("mine")}</h2>
      <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
        {gift && <Room id="gift" icon="gift" title={tp("title")}><PointGift app bare changed={() => void refresh()} /></Room>}
        {back && <Room id="returns" icon="bag" title={tr("title")}><Returns address={contact.address} form={contact.withdrawal} app /></Room>}
        {book && <Room id="addresses" icon="truck" title={ta("title")} lead={ta("lead")}><Addresses start={{ name: profile?.full_name ?? "", phone: (profile as { phone?: string } | null)?.phone ?? "" }} /></Room>}
        {dev && <Room id="devices" icon="lock" title={td("title")} lead={td("lead")}><Devices /></Room>}
        {join && <Room id="join" icon="users" title={tj("title")}><JoinAccounts changed={() => void refresh()} /></Room>}
        {monday && <Room id="monday" icon="mail" title={tmo("title")}><MondayChoice className="text-[16px]" /></Room>}
        {pause && <Room id="pause" icon="moon" title={tpm("title")}><PauseMe /></Room>}
        {priv && <Room id="privacy" icon="shield" title={tpv("title")} lead={tpv("lead")}><PrivacyCentre app /></Room>}
        {bin && <Room id="trash" icon="trash" title={tb("title")} lead={tb("lead")}><Trash /></Room>}
      </div>
    </section>
  );
}
