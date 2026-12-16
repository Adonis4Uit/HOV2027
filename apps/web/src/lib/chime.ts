/** A soft bell (two sine partials and a slow fade) for turning a card. Quiet, and silent if sound is blocked. */
export function chime(volume = 0.18) {
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctx = W.AudioContext ?? W.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    out.connect(ctx.destination);
    for (const [f, g] of [[880, 1], [1318.5, 0.45], [1760, 0.2]] as const) {
      const o = ctx.createOscillator();
      const v = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      v.gain.value = g;
      o.connect(v).connect(out);
      o.start(now);
      o.stop(now + 2.5);
    }
    setTimeout(() => void ctx.close().catch(() => undefined), 2800);
  } catch {
    /* no sound */
  }
}
