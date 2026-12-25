import Image, { type StaticImageData } from "next/image";
import { AUTH_PAGES_DEFAULT, type AuthPages } from "@/lib/auth-pages-type";

/** Split-screen frame for sign-in pages: an editorial picture beside a quiet form. */
export function AuthShell({ image, kicker, title, lead, children, o = AUTH_PAGES_DEFAULT }: { image: StaticImageData | string; kicker: string; title: string; lead?: string; children: React.ReactNode; /** Switches from Admin › Site editor › «Login and account». */ o?: AuthPages }) {
  return (
    <section className={`mx-auto grid min-h-[calc(100svh-var(--hov-header-h))] max-w-[1440px] grid-cols-1 ${o.pic ? "lg:grid-cols-2" : ""}`}>
      {o.band && (
        <div className="relative h-40 overflow-hidden bg-[#0C0B0D] sm:h-52 lg:hidden">
          <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-90" placeholder={typeof image === "string" ? "empty" : "blur"} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>
      )}
      <div className={`relative hidden overflow-hidden bg-[#0C0B0D] ${o.pic ? "lg:block" : ""}`}>
        <Image src={image} alt="" fill sizes="50vw" className="object-cover opacity-90" placeholder={typeof image === "string" ? "empty" : "blur"} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <p className="absolute bottom-10 left-10 max-w-sm font-display text-3xl leading-tight text-white italic">House of Venus</p>
      </div>
      <div className={`flex justify-center px-6 md:px-16 ${o.band ? "items-start py-10 lg:items-center lg:py-16" : "items-center py-16"}`}>
        <div className="w-full max-w-md">
          {o.kicker && <p className="hov-rise mb-5 text-[11px] tracking-[0.32em] text-muted uppercase">{kicker}</p>}
          <h1 className=" font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.95] tracking-[-0.02em]">
            <span className="hov-mask"><span>{title}</span></span>
          </h1>
          {o.lead && lead && <p className="hov-rise mt-5 text-[15px] leading-relaxed text-muted">{lead}</p>}
          <div className="hov-rise mt-10 [animation-delay:200ms]">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Shared input look for account forms. */
export const fieldClass =
  "h-12 w-full border-b border-hairline bg-transparent text-[15px] transition-colors placeholder:text-muted focus:border-ink focus:outline-none";
export const labelClass = "block text-[11px] tracking-[0.19em] text-muted uppercase";
export const buttonClass =
  "inline-flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] font-medium tracking-[0.28em] text-bg uppercase transition-colors duration-500 hover:bg-plum disabled:opacity-50 dark:hover:bg-gold";
