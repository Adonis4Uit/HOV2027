import { Icon, type IconName } from "@/components/icons/Icon";
import { InnerHead, type Up } from "@/components/ui/InnerHead";

/** The calm header of the extra pages (auctions, looks, care, birthday…). */
export function ExtrasHead({ kicker, title, lead, icon = "star", up = ["home"], pic, children }: { /** A picture of Admin › Images › Openings. */ pic?: string; kicker: string; title: string; lead?: string; icon?: IconName; up?: Up[]; children?: React.ReactNode }) {
  return (
    <InnerHead width="mid" pic={pic} up={up} kicker={<><Icon name={icon} className="h-4 w-4" /> {kicker}</>} title={title} lead={lead}>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </InnerHead>
  );
}
