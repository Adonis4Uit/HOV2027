import { describe, expect, it } from "vitest";
import { ascendant, computePortrait, midheaven, norm360 } from "../src/index.js";

const Lublin = { timeZone: "Europe/Warsaw", latitude: 51.25, longitude: 22.57 }, Napoli = { timeZone: "Europe/Rome", latitude: 40.85, longitude: 14.27 };
describe("portrait", () => {
  it("gives the three pillars with time and place", () => {
    const p = computePortrait({ date: "1994-05-02", time: "10:20", place: Lublin });
    expect(p.exact).toBe(true); expect(p.ascendant?.sign).toBe("leo"); expect(p.points.Venus.sign).toBe("gemini"); expect(p.points.Venus.house).toBe(11);
    expect(p.ruler).toBe("Sun"); expect(p.options).toEqual([]);
  });
  it("the Sun is near the Ascendant at sunrise and near the Midheaven at true noon", () => {
    const noon = new Date("2026-03-20T12:07:00Z"); // Greenwich, equinox: the Sun crosses the meridian ~12:07 UT
    expect(Math.min(norm360(midheaven(noon, 0)), 360 - norm360(midheaven(noon, 0)))).toBeLessThan(2);
    const rise = new Date("2026-03-20T06:05:00Z"), d = norm360(ascendant(rise, 51.5, 0));
    expect(Math.min(d, 360 - d)).toBeLessThan(4);
  });
  it("without the time lists the rising signs of the day, in order and without gaps", () => {
    const o = computePortrait({ date: "1990-07-15", place: Napoli }).options;
    expect(new Set(o.map((x) => x.sign)).size).toBe(12); expect(o[0]!.from).toBe("00:00"); expect(o.at(-1)!.to).toBe("00:00");
    for (let i = 1; i < o.length; i++) expect(o[i]!.from).toBe(o[i - 1]!.to);
    // Every option agrees with the chart made for a time inside it.
    for (const x of o.slice(1, -1)) { const [h, m] = x.from.split(":").map(Number), t = h! * 60 + m! + 5; const p = computePortrait({ date: "1990-07-15", time: `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, place: Napoli }); expect(p.ascendant?.sign).toBe(x.sign); }
  });
  it("a part of the day leaves a few", () => {
    const o = computePortrait({ date: "1990-07-15", from: 6, to: 12, place: Napoli }).options;
    expect(o.length).toBeGreaterThanOrEqual(3); expect(o.length).toBeLessThanOrEqual(5);
  });
  it("says when a planet changes sign that day", () => {
    let moon = 0; for (let d = 1; d <= 28; d++) if (computePortrait({ date: `1990-07-${String(d).padStart(2, "0")}`, place: Napoli }).points.Moon.turns) moon++;
    expect(moon).toBeGreaterThanOrEqual(11); expect(moon).toBeLessThanOrEqual(13);
    expect(computePortrait({ date: "1990-07-15", time: "10:00", place: Napoli }).points.Moon.turns).toBeNull();
  });
});

describe("what touches Venus", () => {
  it("never puts Venus far from the Sun or Mercury, and keeps the nearest first", () => {
    for (let y = 1960; y < 2010; y += 3) { const v = computePortrait({ date: `${y}-06-11`, time: "12:00", place: Lublin }).venus; for (const x of v) { if (x.body === "Sun") expect(x.type).toBe("conjunction"); if (x.body === "Mercury") expect(["conjunction", "sextile"]).toContain(x.type); } expect([...v].sort((a, b) => a.orb - b.orb)).toEqual(v); }
  });
  it("finds the conjunction of Venus and Jupiter of 27 August 2016", () => { expect(computePortrait({ date: "2016-08-27", time: "22:00", place: Lublin }).venus[0]).toMatchObject({ body: "Jupiter", type: "conjunction" }); });
});
