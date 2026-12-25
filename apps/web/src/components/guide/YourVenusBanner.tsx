"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";

/** Personal line on a sign page: "this is your Venus", "yours is in …", or how to find out. */
export function YourVenusBanner({ sign, names, labels }: { sign: Sign; names: Record<string, string>; labels: { yours: string; yoursText: string; other: string; otherCta: string; guest: string; guestCta: string; profile: string } }) {
  const { profile, loading } = useAuth();
  if (loading) return <div className="h-[76px]" />;
  const mine = profile?.venus_sign as Sign | null | undefined;
  if (mine === sign)
    return (
      <div className="hov-rise relative flex flex-wrap items-center gap-4 overflow-hidden border border-gold bg-gold/10 px-5 py-4">
        <SignGlyph sign={sign} variant="emblem" className="h-12 w-12" />
        <div className="flex-1">
          <p className="font-display text-2xl leading-tight italic">{labels.yours}</p>
          <p className="text-sm text-muted">{labels.yoursText}</p>
        </div>
        <Link href="/account/profile" className="text-[11px] tracking-[0.19em] uppercase hover:text-gold">{labels.profile} →</Link>
      </div>
    );
  if (mine)
    return (
      <div className="flex flex-wrap items-center gap-4 border border-hairline px-5 py-4">
        <SignGlyph sign={mine} className="h-6 w-6 text-gold" />
        <p className="flex-1 text-sm">{labels.other.replace("{sign}", names[mine] ?? mine)}</p>
        <Link href={`/venus/${mine}`} className="text-[11px] tracking-[0.19em] uppercase hover:text-gold">{labels.otherCta} →</Link>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-4 border border-hairline px-5 py-4">
      <Icon name="venus" className="h-6 w-6 text-gold" />
      <p className="flex-1 font-display text-xl italic">{labels.guest}</p>
      <Link href="/calculator" className="inline-flex h-10 items-center bg-ink px-5 text-[11px] tracking-[0.19em] text-bg uppercase hover:bg-plum">{labels.guestCta}</Link>
    </div>
  );
}
