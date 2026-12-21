// 3D idea 33: the lantern of the oracle. It hangs from the top of the panel, lights up when a question is asked and lets out
// the smoke in which the answer takes shape (class hov-smoke on the answer).
export function OracleLantern({ lit, smoke, className }: { lit: boolean; smoke: boolean; className?: string }) {
  return (
    <span aria-hidden data-lit={lit ? "1" : undefined} className={`hov-lantern pointer-events-none ${className ?? ""}`}>
      <svg viewBox="0 0 100 190" className="w-full overflow-visible">
        <defs>
          <linearGradient id="ln-g" x1="0" x2="1"><stop offset="0" stopColor="#6b4a1e" /><stop offset=".35" stopColor="#f3e2b8" /><stop offset=".6" stopColor="#c6a15b" /><stop offset="1" stopColor="#4a3215" /></linearGradient>
          <radialGradient id="ln-l"><stop offset="0" stopColor="#fff6d8" /><stop offset=".35" stopColor="#ffcf73" stopOpacity=".95" /><stop offset="1" stopColor="#c8561f" stopOpacity=".15" /></radialGradient>
        </defs>
        <path d="M50 0V44" stroke="url(#ln-g)" strokeWidth="2" strokeDasharray="5 2.5" />
        <circle cx="50" cy="48" r="6" fill="none" stroke="url(#ln-g)" strokeWidth="2.5" />
        <path d="M50 54c4 10 26 14 28 26H22c2-12 24-16 28-26z" fill="url(#ln-g)" />
        <path d="M24 80h52l5 62H19z" fill="#1b0d08" fillOpacity=".75" />
        <path className="hov-lantern__light" d="M24 80h52l5 62H19z" fill="url(#ln-l)" />
        <path className="hov-lantern__flame" d="M50 98c9 12 10 18 8 25-1 6-5 9-8 9s-7-3-8-9c-2-7-1-13 8-25z" fill="#fff3c4" />
        <g fill="none" stroke="url(#ln-g)" strokeWidth="2.6"><path d="M24 80h52l5 62H19zM41 80l-3 62M59 80l3 62M22 111h56" /></g>
        <path d="M15 142h70l-6 9H21zM40 151h20l-10 14z" fill="url(#ln-g)" />
      </svg>
      {smoke && <span className="absolute inset-x-0 top-[74%]">{[0, 1, 2, 3].map((i) => <i key={i} className="hov-lantern__puff" style={{ animationDelay: `${i * 0.35}s`, left: `${20 + i * 14}%` }} />)}</span>}
    </span>
  );
}
