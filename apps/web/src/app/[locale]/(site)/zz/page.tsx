import { setRequestLocale } from "next-intl/server";
import { ToastProvider } from "@/components/admin/Toaster";
import { ZZ } from "./zz";
export default async function P({ params }: { params: Promise<{ locale: string }> }) { const { locale } = await params; setRequestLocale(locale); return <ToastProvider><section className="mx-auto max-w-[1100px] hov-x pt-8"><ZZ /></section></ToastProvider>; }
