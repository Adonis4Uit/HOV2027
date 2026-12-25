"use client";
import { useFeature } from "@/components/ui/SiteUi";
import { useEffect, useRef, useState, useTransition } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/icons/Icon";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { Orbits } from "@/components/ui/Orbits";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import type { Maintenance } from "@/lib/settings";
import { cn } from "@/lib/cn";

/** Pages that stay open while the site is closed: sign-in pages and the team entrance (/ciaobella). */
const OPEN = ["/login", "/register", "/forgot-password", "/reset-password", "/unsubscribe", "/ciaobella"];

type Labels = { title: string; lead: string; strip: string; staff: string; manage: string; stripTitle: string; stripText: string; hide: string; disabling: string };

/**
 * Maintenance mode (Admin › Sections). Visitors get a closed page that covers the site from the first paint; the roles
 * chosen in Admin (default: admins; the super admin always) keep working on the live site under a small glass bar.
 * No flash for the team: a tiny script, run before the first paint, hides the closed page while a signed-in session
 * is being read (visitors without a session see it at once).
 */
export function MaintenanceGate({ message, labels, maint }: { message: string; labels: Labels; maint: Maintenance }) {
  const { profile, loading } = useAuth();
  const path = usePathname();
  const roles = maint.roles?.length ? maint.roles : ["admin"];
  const p = profile as ({ role?: string; super?: boolean } | null);
  const allowed = !!p && (!!p.super || roles.includes(p.role ?? ""));
  const open = OPEN.some((x) => path.startsWith(x));
  const closed = !allowed && !open;

  useEffect(() => {
    document.documentElement.style.overflow = closed && !loading ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [closed, loading]);

  if (allowed) return <StaffBar labels={labels} maint={maint} />;
  if (!closed) return null;
  return (
    <>
      {/* Before the first paint: a signed-in browser waits for its account instead of flashing the closed page. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(/sb-[^=]*-auth-token/.test(document.cookie))document.documentElement.dataset.hovSess="1"}catch(e){}` }} />
      <div className={cn("fixed inset-0 z-[300] flex flex-col items-center justify-center overflow-hidden bg-[#0C0B0D] px-6 text-center text-[#EDE6DA]", loading && "hov-gate-wait")} role="dialog" aria-modal="true" aria-label={labels.title}>
        <CosmicBackdrop wheel="center" />
        <div className="relative flex max-w-xl flex-col items-center">
          <Logo className="h-12 w-auto text-[#EDE6DA] md:h-16" />
          <Orbits className="mt-10 w-72 text-[#EDE6DA] md:w-96" />
          <p className="mt-8 text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{labels.title}</p>
          <p className="mt-5 font-display text-[clamp(2rem,5vw,3.4rem)] leading-[1.05]">{message || labels.lead}</p>
          <Link href="/ciaobella" className="mt-12 text-[11px] tracking-[0.19em] text-[#EDE6DA]/40 uppercase hover:text-[#C9A46A]">{labels.staff}</Link>
        </div>
      </div>
    </>
  );
}

/** Glass bar for the team: two lines, «Turn off» and «Hide» (until the page is reloaded); it slides away while
 *  scrolling down and comes back when scrolling up. */
function StaffBar({ labels, maint }: { labels: Labels; maint: Maintenance }) {
  const [hidden, setHidden] = useState(false);
  const [away, setAway] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const last = useRef(0);
  // Default: shown only at the top of the page, gone while scrolling. Switch «maintBarSticky» on = always shown.
  const sticky = useFeature("maintBarSticky");
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last.current) < 6) return;
      setAway(!sticky && y > 80);
      last.current = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [sticky]);
  if (hidden) return null;
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]",
        "top-[calc(var(--hov-header-h,64px)+8px)]",
        // Gone = really gone: no invisible box left over the header (it blocked the menu, bell, profile and bag).
        away ? "invisible -translate-y-[140%] opacity-0 [&_*]:pointer-events-none" : "translate-y-0 opacity-100",
      )}
    >
      <div className="pointer-events-auto relative flex w-full max-w-xl items-center gap-3 overflow-hidden rounded-2xl border border-white/40 bg-[#C6A15B]/70 px-3 py-2 text-[#1A140C] shadow-[0_18px_40px_-20px_rgba(0,0,0,.55)] backdrop-blur-md backdrop-saturate-150">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent" />
        <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/35"><Icon name="settings" className="h-4 w-4" /></span>
        <span className="relative min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[11px] font-semibold tracking-[0.16em] uppercase">{labels.stripTitle}</span>
          <span className="block truncate text-[12px] text-[#1A140C]/75">{labels.stripText}</span>
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => { const r = await setSetting("maintenance", { ...maint, enabled: false }); if (r.ok) router.refresh(); })}
          className="relative shrink-0 rounded-full bg-[#1A140C] px-3 py-1.5 text-[11px] font-semibold tracking-[0.11em] text-[#F3E9D2] uppercase transition hover:bg-black"
        >
          {pending ? labels.disabling : labels.manage}
        </button>
        <button type="button" onClick={() => setHidden(true)} className="relative shrink-0 rounded-full border border-[#1A140C]/30 px-3 py-1.5 text-[11px] font-semibold tracking-[0.11em] uppercase transition hover:bg-white/30">
          {labels.hide}
        </button>
      </div>
    </div>
  );
}
