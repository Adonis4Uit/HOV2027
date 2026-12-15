/**
 * Shown the instant a link is tapped while the next page is prepared on the server. The Venus orb
 * itself lives in NavMotion's veil (so it appears on every move, even instant ones); this shell only
 * keeps the page tall, so the footer and the phone's toolbars don't jump.
 */
export default function Loading() {
  return (
    <div className="hov-loading flex min-h-[100svh] items-center justify-center" role="status" aria-live="polite">
      <span className="sr-only">…</span>
    </div>
  );
}
