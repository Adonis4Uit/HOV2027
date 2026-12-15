/* eslint-disable @next/next/no-img-element */

/** Official marks bundled in /public/payments; names without a file get a neat text badge. */
const FILES: Record<string, string> = {
  visa: "visa", mastercard: "mastercard", maestro: "maestro", paypal: "paypal",
  amex: "amex", "american express": "amex", "apple pay": "applepay", applepay: "applepay",
  "google pay": "googlepay", googlepay: "googlepay",
};

export function PaymentMarks({ methods, label }: { methods: string[]; label: string }) {
  return (
    <ul aria-label={label} className="flex flex-wrap items-center justify-center gap-1.5">
      {methods.map((m) => {
        const file = FILES[m.trim().toLowerCase()];
        return (
          <li key={m} title={m} className="h-6">
            {file ? (
              <img src={`/payments/${file}.svg`} alt={m} width={38} height={24} loading="lazy" className="h-6 w-[38px] rounded-[3px] shadow-[0_0_0_1px_rgba(0,0,0,0.06)]" />
            ) : (
              <span className="flex h-6 min-w-[38px] items-center justify-center rounded-[3px] bg-white px-1.5 text-[8.5px] font-bold tracking-[0.02em] text-[#111] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]">
                {m}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
