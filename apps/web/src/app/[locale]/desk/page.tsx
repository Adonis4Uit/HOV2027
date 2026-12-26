import { redirect } from "@/i18n/navigation";
import { getDesks } from "@/lib/desk-server";

/** /desk: the first panel of who arrives. */
export default async function DeskStart({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params, { mine } = await getDesks();
  return redirect({ href: mine[0] ? `/desk/${mine[0].id}` : "/account", locale });
}
