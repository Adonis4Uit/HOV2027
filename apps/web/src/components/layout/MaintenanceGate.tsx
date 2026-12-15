"use client";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/icons/Icon";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { Orbits } from "@/components/ui/Orbits";
import { Link, usePathname } from "@/i18n/navigation";

const OPEN = ["/login", "/register", "/forgot-password", "/reset-password", "/unsubscribe"];

/**
 * Maintenance mode (Admin › Sections). Visitors get a closed page that covers the site from the
 * first paint; the team (any role but customer) keeps working on the live site under a gold strip.
 */
export function MaintenanceGate({ message, labels }: { message: string; labels: { title: string; lead: string; strip: string; staff: string; manage: string } }) {
  const { profile, loading } = useAuth();
  const path = usePathname();
  const staff = !!profile && profile.role !== "customer";
  const open = OPEN.some((p) => path.startsWith(p));
  const closed = !staff && !open;

  useEffect(() => {
    document.documentElement.style.overflow = closed && !loading ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [closed, loading]);

  if (staff)
    return (
      <div className="sticky top-0 z-[60] flex items-center justify-center gap-3 bg-gold px-4 py-2 text-center text-[10px] font-semibold tracking-[0.22em] text-[#0C0B0D] uppercase">
        <Icon name="settings" className="h-3.5 w-3.5" /> {labels.strip}
        <Link href="/admin/sections" className="underline underline-offset-2">{labels.manage}</Link>
      </div>
    );
  if (!closed) return null;
  return (
    <div className="fixed inset-0 z-[300] flex flex-col items-center justify-center overflow-hidden bg-[#0C0B0D] px-6 text-center text-[#EDE6DA]" role="dialog" aria-modal="true" aria-label={labels.title}>
      <CosmicBackdrop wheel="center" />
      <div className="relative flex max-w-xl flex-col items-center">
        <Logo className="h-12 w-auto text-[#EDE6DA] md:h-16" />
        <Orbits className="mt-10 w-72 text-[#EDE6DA] md:w-96" />
        <p className="mt-8 text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{labels.title}</p>
        <p className="mt-5 font-display text-[clamp(2rem,5vw,3.4rem)] leading-[1.05]">{message || labels.lead}</p>
        <Link href="/login" className="mt-12 text-[10px] tracking-[0.24em] text-[#EDE6DA]/40 uppercase hover:text-[#C9A46A]">{labels.staff}</Link>
      </div>
    </div>
  );
}
