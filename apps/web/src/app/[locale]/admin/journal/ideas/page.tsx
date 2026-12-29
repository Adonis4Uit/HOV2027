import { redirect } from "@/i18n/navigation";

/** The address of the notices about new questions to the editors: they are read in Admin › Journal › Questions. */
export default async function Ideas({ params }: { params: Promise<{ locale: string }> }) { const { locale } = await params; return redirect({ href: "/admin/journal?tab=questions", locale }); }
