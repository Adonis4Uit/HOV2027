// Runs before the page starts. A picture that does not arrive (the first visit after a deploy, when many are being prepared together,
// or a weak connection) is asked for again by itself, twice at most, instead of leaving a hole in the page (28/12/2026).
const tries = new WeakMap<HTMLImageElement, number>();
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !/\/_next\/image\?|\/gen\/|\/files\//.test(img.currentSrc || img.src)) return;
    const n = tries.get(img) ?? 0;
    if (n >= 2) return;
    tries.set(img, n + 1);
    window.setTimeout(() => {
      if (!img.isConnected || img.naturalWidth) return;
      const { src, srcset } = img;
      if (srcset) img.srcset = srcset;
      img.src = src;
    }, 1200 * (n + 1) + Math.random() * 800);
  },
  true,
);
