/** Two smooth series over 30 days, drawn in SVG (no chart library needed). */
export function MiniChart({ data, labels }: { data: { day: string; orders: number; users: number }[]; labels: { orders: string; users: string } }) {
  const W = 640, H = 180, P = 8;
  const max = Math.max(1, ...data.map((d) => Math.max(d.orders, d.users)));
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, data.length - 1);
  const y = (v: number) => H - P - (v / max) * (H - 2 * P - 10);
  const path = (k: "orders" | "users") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(" ");
  // No data yet: no line instead of a broken one.
  const area = !data.length ? "" : `${path("orders")} L${x(data.length - 1)},${H - P} L${x(0)},${H - P} Z`;
  const total = (k: "orders" | "users") => data.reduce((s, d) => s + d[k], 0);
  return (
    <div>
      <div className="mb-4 flex gap-6 text-xs">
        <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#B08D57]" />{labels.orders} <b className="font-mono">{total("orders")}</b></span>
        <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#5B3A6B]" />{labels.users} <b className="font-mono">{total("users")}</b></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" preserveAspectRatio="none" role="img" aria-label={`${labels.orders} / ${labels.users}`}>
        <defs>
          <linearGradient id="hov-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#B08D57" stopOpacity="0.25" />
            <stop offset="1" stopColor="#B08D57" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={P} x2={W - P} y1={P + f * (H - 2 * P)} y2={P + f * (H - 2 * P)} stroke="currentColor" strokeOpacity="0.06" />
        ))}
        <path d={area} fill="url(#hov-area)" />
        <path d={path("users")} fill="none" stroke="#5B3A6B" strokeWidth="1.6" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={path("orders")} fill="none" stroke="#B08D57" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-black/40 dark:text-white/40">
        <span>{data[0]?.day.slice(5)}</span>
        <span>{data[data.length - 1]?.day.slice(5)}</span>
      </div>
    </div>
  );
}
