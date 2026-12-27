"use client";
import { MyFace } from "@/components/ui/Face";
import { startEditing } from "@/components/admin/live/EditHere";
import { useLocale } from "next-intl";
import { DoorRows } from "@/components/team/Doors";
import { TestReturn } from "@/components/admin/TestReturn";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, type IconName, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { UMItem, UMStyle, UserMenu, UL } from "@/lib/user-menu";

export const umLabel = (it: { key?: string; label?: Partial<Record<UL, string>> }, locale: string, t: (k: string) => string) =>
  it.label?.[locale as UL] || it.label?.en || it.label?.pl || (it.key ? t(it.key) : "");

/** Classes of each look, shared by the drop-down and the phone menu. */
export const UM_CLS: Record<UMStyle, string> = {
  list: "group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gold/10",
  dark: "group flex items-center gap-3 border-y border-hairline bg-ink px-4 py-3.5 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum",
  soft: "hov-um-soft group mx-3 my-1.5 flex items-center gap-3 rounded-xl px-3 py-3 text-[11px] tracking-[0.22em] uppercase transition-colors",
  pill: "group mx-3 mt-1.5 flex items-center gap-3 rounded-full border border-gold/45 bg-gold/10 px-3.5 py-2 text-[11px] tracking-[0.2em] uppercase transition-colors hover:bg-gold/20",
};

const EDIT = { pl: "Popraw tę stronę", en: "Correct this page", it: "Correggi questa pagina" };
/** Starts «Correct on the page» (N90, F12) in this window. */
export function EditButton({ onClick }: { onClick?: () => void }) {
  const L = useLocale();
  return <button type="button" role="menuitem" onClick={() => { onClick?.(); startEditing(); }} className={cn(UM_CLS.list, "w-full text-left")}><span className="text-gold"><Icon name="edit" className="h-4 w-4" /></span><span>{EDIT[L as "it"] ?? EDIT.en}</span></button>;
}

function ItemIcon({ it, style }: { it: Pick<UMItem, "icon" | "iconUrl">; style: UMStyle }) {
  const inner = it.iconUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={it.iconUrl} alt="" className="h-4 w-4 object-contain" />
  ) : (
    <Icon name={(it.icon ?? "star") as IconName} className="h-4 w-4" />
  );
  if (style === "dark") return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C6A15B] text-[#C6A15B]">{inner}</span>;
  if (style === "soft") return <span className="hov-um-soft-ic flex h-8 w-8 shrink-0 items-center justify-center rounded-full">{inner}</span>;
  return <span className="text-gold transition-transform duration-300 group-hover:scale-110">{inner}</span>;
}

export function UMLink({ it, style, label, onClick, href, preview }: { it: Pick<UMItem, "icon" | "iconUrl" | "newTab">; style: UMStyle; label: string; onClick?: () => void; href: string; preview?: boolean }) {
  const body = (
    <>
      <ItemIcon it={it} style={style} />
      <span className="transition-transform duration-300 group-hover:translate-x-0.5">{label}</span>
      {(style === "dark" || style === "soft") && <Icon name="arrow" className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />}
    </>
  );
  if (preview) return <span className={UM_CLS[style]}>{body}</span>;
  if (/^https?:/.test(href)) return <a href={href} target={it.newTab ? "_blank" : undefined} rel="noreferrer" role="menuitem" onClick={onClick} className={UM_CLS[style]}>{body}</a>;
  return <Link href={href} role="menuitem" onClick={onClick} target={it.newTab ? "_blank" : undefined} className={UM_CLS[style]}>{body}</Link>;
}

/** The inside of the member drop-down: used by the header and by the live preview in the dashboard. */
export function UserMenuPanel({
  menu, locale, t, roleLabel, name, initial, venus, staff, work = "/admin", canEdit, hovAppAccount, onNavigate, onSignOut, preview,
}: {
  menu: UserMenu; locale: string; t: (k: string) => string; roleLabel: string; name: string; initial: string; venus: Sign | null;
  staff: boolean; /** An administrator, with «Correct this page» on. */ canEdit?: boolean; /** The administration, or the panel of who has no administration. */ work?: string; hovAppAccount: boolean; onNavigate?: () => void; onSignOut?: () => void; preview?: boolean;
}) {
  const items = menu.items.filter((it) => it.visible && (!it.staff || staff) && (!it.hovapp || hovAppAccount));
  return (
    <div style={{ fontSize: menu.size }}>
      {menu.head && (
        <div className="flex items-center gap-3 border-b border-hairline p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg text-bg">{preview ? initial : <MyFace sizes="48px">{initial}</MyFace>}</span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight">{name}</p>
            {(menu.role || (menu.sign && venus)) && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] tracking-[0.16em] text-muted uppercase">
                {menu.sign && venus && <Icon name={ZODIAC_ICONS[venus]} className="h-3 w-3 text-gold" />}
                {menu.role && roleLabel}
              </p>
            )}
          </div>
        </div>
      )}
      {!preview && <TestReturn variant="menu" onDone={onNavigate} />}
      {staff && menu.admin.visible && !preview && <DoorRows place="menu" admin={!menu.admin.label || !Object.values(menu.admin.label).some(Boolean)} onNavigate={onNavigate} dense className="border-b border-hairline p-2" />}
      {staff && menu.admin.visible && (preview || (work === "/admin" && !!menu.admin.label && Object.values(menu.admin.label).some(Boolean))) && (
        <UMLink it={{ icon: "shield" }} style={menu.admin.style} label={umLabel({ key: "admin", label: menu.admin.label }, locale, t)} href={work} onClick={onNavigate} preview={preview} />
      )}
      {canEdit && !preview && <EditButton onClick={onNavigate} />}
      <ul className={cn("py-2", menu.head && !(staff && menu.admin.visible) && "pt-2")}>
        {items.map((it) => (
          <li key={it.id}>
            <UMLink it={it} style={it.style} label={umLabel(it, locale, t)} href={it.href} onClick={onNavigate} preview={preview} />
          </li>
        ))}
      </ul>
      {menu.logout.visible && (
        <button
          type="button"
          role="menuitem"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 border-t border-hairline px-4 py-3 text-[11px] tracking-[0.22em] text-muted uppercase hover:text-ink"
        >
          <Icon name="logout" className="h-4 w-4" /> {umLabel({ key: "logout", label: menu.logout.label }, locale, t)}
        </button>
      )}
    </div>
  );
}
