import { setRequestLocale } from "next-intl/server";
import { MyWords } from "@/components/account/MyWords";

/** H58: may we quote this sentence of yours? Always open, also with the switch off, so that a yes can be taken back. */
export default async function WordsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyWords />;
}
