import { Icon } from "@/components/icons/Icon";

export function NoAccess({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <Icon name="lock" className="h-8 w-8 text-[#B08D57]" />
      <p className="text-sm text-black/55 dark:text-white/55">{text}</p>
    </div>
  );
}
