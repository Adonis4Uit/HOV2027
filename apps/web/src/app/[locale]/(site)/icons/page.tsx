import { redirect } from "@/i18n/navigation";

/** Short address of the 24 style icons. */
export default async function IconsShort({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: "/astrology/icons", locale });
}
