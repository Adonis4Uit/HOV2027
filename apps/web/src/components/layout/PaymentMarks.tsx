/* eslint-disable @next/next/no-img-element */
import { PAYMENT_FILES, type PaymentMethod } from "@/lib/site-structure";

/** Payment marks in the footer: an uploaded image, an official bundled file, or a neat text badge. */
export function PaymentMarks({ methods, label }: { methods: PaymentMethod[]; label: string }) {
  return (
    <ul aria-label={label} className="flex flex-wrap items-center justify-center gap-1.5">
      {methods.filter((m) => m.visible !== false).map((m) => {
        const src = m.image || PAYMENT_FILES[m.name.trim().toLowerCase()];
        return (
          <li key={m.name} title={m.name} className="h-6">
            {src ? (
              <img src={src} alt={m.name} width={38} height={24} loading="lazy" className="h-6 w-[38px] rounded-[3px] bg-white object-contain shadow-[0_0_0_1px_rgba(0,0,0,0.06)]" />
            ) : (
              <span className="flex h-6 min-w-[38px] items-center justify-center rounded-[3px] bg-white px-1.5 text-[8.5px] font-bold tracking-[0.02em] text-[#111] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">{m.name}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
