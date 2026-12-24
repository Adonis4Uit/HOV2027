/** The certificate of a course as a picture (1600×1130), drawn on the phone: nothing leaves it. */
export function certificatePng(o: { title: string; name: string; text: string; date: string; score: string; sign?: string }): string {
  const c = document.createElement("canvas"); c.width = 1600; c.height = 1130;
  const g = c.getContext("2d")!, grd = g.createLinearGradient(0, 0, 1600, 1130);
  grd.addColorStop(0, "#160910"); grd.addColorStop(1, "#2A0B1D"); g.fillStyle = grd; g.fillRect(0, 0, 1600, 1130);
  g.strokeStyle = "#C9A46A"; g.lineWidth = 3; g.strokeRect(50, 50, 1500, 1030); g.lineWidth = 1; g.strokeRect(70, 70, 1460, 990);
  const line = (t: string, y: number, size: number, col: string, st = "") => { g.fillStyle = col; let s = size; do { g.font = `${st} ${s}px Georgia, serif`; s -= 2; } while (g.measureText(t).width > 1360 && s > 18); g.fillText(t, 800, y); };
  g.textAlign = "center";
  line("HOUSE OF VENUS", 190, 30, "#C9A46A", "500"); line(o.sign ?? "♀", 330, 120, "#C9A46A"); line(o.title, 430, 44, "#F3ECE0", "italic"); line(o.name.slice(0, 40), 570, 84, "#F3ECE0"); line(o.text, 660, 32, "#EDE6DA"); line(o.date, 860, 26, "#C9A46A"); line(o.score, 910, 26, "#C9A46A");
  return c.toDataURL("image/png");
}
export function saveCertificate(o: Parameters<typeof certificatePng>[0], file: string) { const a = document.createElement("a"); a.href = certificatePng(o); a.download = file; a.click(); }
