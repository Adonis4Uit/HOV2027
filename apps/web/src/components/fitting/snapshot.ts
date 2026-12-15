/** A picture of the look to keep or share: the mannequin on the house stage, with its title and Venus. */
export async function composeLook(figure: string, text: { title: string; line: string; pieces: string[] }, fonts: { display: string; sans: string }): Promise<Blob | null> {
  const img = await new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = figure;
  });
  if (!img) return null;
  const W = 1080, H = 1440;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(W / 2, H * 0.32, 60, W / 2, H * 0.4, H * 0.75);
  g.addColorStop(0, "#3A1630");
  g.addColorStop(1, "#150A16");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(W / 2, H, 20, W / 2, H, W * 0.7);
  glow.addColorStop(0, "rgba(201,164,106,.22)");
  glow.addColorStop(1, "rgba(201,164,106,0)");
  x.fillStyle = glow;
  x.fillRect(0, 0, W, H);
  // The figure, as large as the frame allows above the caption.
  const area = { w: W, h: H - 250 };
  const k = Math.min(area.w / img.width, area.h / img.height);
  x.drawImage(img, (W - img.width * k) / 2, 40 + (area.h - img.height * k) / 2, img.width * k, img.height * k);
  x.strokeStyle = "rgba(201,164,106,.55)";
  x.lineWidth = 2;
  x.strokeRect(36, 36, W - 72, H - 72);
  x.textAlign = "center";
  x.fillStyle = "#C9A46A";
  x.font = `500 22px ${fonts.sans}`;
  x.letterSpacing = "8px";
  x.fillText("HOUSE OF VENUS", W / 2, 104);
  x.letterSpacing = "0px";
  x.fillStyle = "#EDE6DA";
  x.font = `400 58px ${fonts.display}`;
  x.fillText(text.title, W / 2, H - 196, W - 160);
  x.font = `italic 400 30px ${fonts.display}`;
  x.fillStyle = "rgba(237,230,218,.8)";
  x.fillText(text.line, W / 2, H - 146, W - 160);
  x.font = `400 21px ${fonts.sans}`;
  x.fillStyle = "rgba(237,230,218,.6)";
  x.fillText(text.pieces.join("  ·  "), W / 2, H - 100, W - 160);
  x.font = `500 18px ${fonts.sans}`;
  x.letterSpacing = "6px";
  x.fillStyle = "#C9A46A";
  x.fillText("HOUSEOFVENUS.PL", W / 2, H - 58);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

/** Shares the picture on phones (share sheet), saves it elsewhere. */
export async function deliver(blob: Blob, name: string, title: string) {
  const file = new File([blob], `${name}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
