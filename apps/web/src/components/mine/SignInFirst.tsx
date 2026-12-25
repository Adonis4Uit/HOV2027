"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { Link } from "@/i18n/navigation";

/** A room of the account opened from the HOV APP: without an account, the way in. */
export function SignInFirst({ here, app, children }: { here: string; app?: boolean; children: React.ReactNode }) {
  const { user, loading } = useAuth(), t = useTranslations("Mine");
  if (loading) return <div className="h-72 animate-pulse rounded-3xl bg-current/[0.05]" aria-busy />;
  if (!user) return <p className="text-center"><Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className="inline-flex min-h-13 items-center rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#17120F]">{t("signIn")}</Link></p>;
  return children;
}
