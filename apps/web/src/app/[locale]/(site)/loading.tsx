/**
 * Shown the instant a link is tapped while the next page is prepared on the server: the Venus orb in
 * orbit. Next.js prefetches this shell, so taps on the bottom bar and menus answer immediately.
 */
export default function Loading() {
  return (
    <div className="hov-loading flex min-h-[70vh] items-center justify-center" role="status" aria-live="polite">
      <div className="relative h-24 w-24 animate-[hov-fade-in_0.5s_0.35s_both]">
        <span className="absolute inset-0 animate-[hov-spin_2.4s_linear_infinite] rounded-full border border-dashed border-gold/50" />
        <span className="absolute inset-3 animate-[hov-spin_5s_linear_infinite_reverse] rounded-full border border-hairline" />
        <span className="absolute top-0 left-1/2 -mt-1 -ml-1 h-2 w-2 animate-[hov-spin_2.4s_linear_infinite] rounded-full bg-gold [transform-origin:4px_52px]" />
        <span className="absolute inset-0 flex items-center justify-center font-display text-3xl text-gold">♀</span>
      </div>
      <span className="sr-only">…</span>
    </div>
  );
}
