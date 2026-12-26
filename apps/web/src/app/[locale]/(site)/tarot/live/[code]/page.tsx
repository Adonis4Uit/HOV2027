import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { LiveTable } from "@/components/live/LiveTable";
import { liveKit } from "@/lib/live-server";

export const metadata: Metadata = { title: "House of Venus", robots: { index: false, follow: false } };
/** One table, reached with its code. */
export default async function LiveCode({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params; setRequestLocale(locale);
  return <div className="min-h-[70vh]"><LiveTable code={code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)} {...(await liveKit(locale))} leave="/tarot/live" /></div>;
}
