"use client";
/**
 * A link from the app to the site, shown or not according to Admin › HOV APP › Areas › «Links to the site»
 * (all / shop only / none). Shop links still disappear when the shop is off (global `[data-shop="off"]` rule).
 */
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { siteLinkAllowed } from "@/lib/app-areas";
import { useAppConfig } from "./AppConfig";

export function useSiteLink() {
  const { areas } = useAppConfig();
  return (href: string) => siteLinkAllowed(href, areas.siteLinks);
}

/** `keep`: when the link is not allowed, its content stays (as a plain block) instead of disappearing. */
export function SiteLink({ keep, ...props }: ComponentProps<typeof Link> & { keep?: boolean }) {
  const ok = useSiteLink();
  const href = typeof props.href === "string" ? props.href : String(props.href.pathname ?? "");
  if (!ok(href)) return keep ? <div className={props.className}>{props.children}</div> : null;
  return <Link {...props} />;
}
