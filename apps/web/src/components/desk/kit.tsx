import { cn } from "@/lib/cn";
import type { L3 } from "@/lib/desks";

export const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export const DeskHead = ({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) => (
  <header className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-5"><div className="max-w-2xl"><h1 className="font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-[1] text-balance">{title}</h1>{lead && <p className="mt-3 text-[17px] leading-relaxed opacity-75">{lead}</p>}</div>{children}</header>
);
export const dBtn = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[var(--desk)] px-6 text-center text-[16px] leading-tight text-[#FBF3E8] transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-[#E8C27A] dark:text-[#1A0A14]";
export const dGhost = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-black/15 px-5 text-center text-[16px] leading-tight transition-colors hover:border-[var(--desk)] disabled:opacity-50 dark:border-white/20 dark:hover:border-[#E8C27A]";
export const dField = "min-h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-[16px] outline-none focus:border-[var(--desk)] dark:border-white/20 dark:bg-white/5 dark:focus:border-[#E8C27A]";
export const dRows = "divide-y divide-black/10 border-y border-black/10 dark:divide-white/12 dark:border-white/12";
export const Nothing = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => <div className="rounded-[24px] border border-black/10 p-7 sm:p-10 dark:border-white/12"><h2 className="font-display text-[1.8rem] leading-tight">{title}</h2><p className="mt-2 max-w-xl text-[17px] leading-relaxed opacity-75">{text}</p>{children && <div className="mt-6">{children}</div>}</div>;
export const Chip = ({ children, tone }: { children: React.ReactNode; tone?: "hot" | "soon" | "ok" }) => <span className={cn("inline-flex min-h-8 items-center rounded-full px-3 text-[14.5px] leading-tight", tone === "hot" ? "bg-[#B0325A] text-white" : tone === "soon" ? "bg-[#E8C27A] text-[#1A0A14]" : tone === "ok" ? "bg-[#2F6B4F] text-white" : "bg-black/[0.07] dark:bg-white/12")}>{children}</span>;
