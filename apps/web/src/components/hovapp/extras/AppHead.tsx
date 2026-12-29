/** Title of an app extra page. The way back is always in the header of the app (AppShell). */
export function AppHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <header className="text-center">
      <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{kicker}</p>
      <h1 className="mt-2 font-display text-[clamp(2.2rem,8vw,3.2rem)] leading-[0.95] text-balance">{title}</h1>
      {lead && <p className="mx-auto mt-3 max-w-md text-[16px] leading-relaxed opacity-80">{lead}</p>}
    </header>
  );
}
