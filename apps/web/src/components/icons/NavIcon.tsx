import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

/**
 * A menu icon: one of the house's line icons, or the owner's own picture (Admin › Site editor, Admin › Sections).
 * A PNG / SVG / WebP with a transparent background takes the colour of the menu, like the built-in icons;
 * a JPEG (no transparency) is shown as it is, in a circle.
 */
export function NavIcon({ name, url, className }: { name?: IconName | string; url?: string; className?: string }) {
  if (url) {
    if (/\.jpe?g(\?|$)/i.test(url)) return <img src={url} alt="" className={cn("rounded-full object-cover", className)} />; // eslint-disable-line @next/next/no-img-element
    const mask = `url("${url}") center / contain no-repeat`;
    return <span aria-hidden className={cn("inline-block bg-current", className)} style={{ WebkitMask: mask, mask }} />;
  }
  return name ? <Icon name={name as IconName} className={className} /> : null;
}
