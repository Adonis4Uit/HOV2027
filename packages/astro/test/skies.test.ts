import { describe, expect, it } from "vitest";
import { ayanamsa, backwards, mansionOf, nextChapter, nightSky, siderealOf, stays, touches, venusChapter, venusCycle } from "../src/skies.js";
const near = (d: Date, s: string, days: number) => expect(Math.abs(d.getTime() - Date.parse(s)) / 86_400_000).toBeLessThan(days);
describe("the cycle of Venus", () => {
  it("knows the meetings with the Sun and the two heights", () => {
    const c = venusCycle(new Date("2025-06-15T12:00:00Z"));
    near(c.meet, "2025-03-23T01:00:00Z", 0.5); near(c.west, "2025-06-01T03:00:00Z", 1.5); near(c.behind, "2026-01-06T16:00:00Z", 0.7); near(c.east, "2026-08-15T00:00:00Z", 2); near(c.next, "2026-10-24T03:00:00Z", 0.7);
  });
  it("puts every day in one chapter, in order", () => {
    let last = 0; for (let d = Date.UTC(2025, 2, 19); d < Date.UTC(2026, 9, 19); d += 86_400_000 * 3) { const n = venusChapter(new Date(d)).n; expect(n).toBeGreaterThanOrEqual(last); last = n; }
    expect(last).toBe(8); expect(venusChapter(new Date("2025-03-23T12:00:00Z")).n).toBe(1); expect(venusChapter(new Date("2026-01-06T12:00:00Z")).n).toBe(5); expect(venusChapter(new Date("2026-10-24T12:00:00Z")).n).toBe(1);
  });
  it("finds the next time of a chapter", () => { const x = nextChapter(5, new Date("2026-03-01T00:00:00Z")); near(new Date((x.from.getTime() + x.to.getTime()) / 2), "2027-08-12T00:00:00Z", 1.5); });
});
describe("Jupiter", () => {
  it("changes sign and goes backwards", () => {
    const s = stays("Jupiter", new Date("2026-01-01T00:00:00Z"), new Date("2027-12-31T00:00:00Z"));
    expect(s.map((x) => x.sign)).toEqual([3, 4, 5]); near(s[1]!.from, "2026-06-30T05:00:00Z", 1); near(s[2]!.from, "2027-07-26T05:00:00Z", 1);
    const b = backwards("Jupiter", new Date("2026-06-01T00:00:00Z"), new Date("2027-06-01T00:00:00Z")); expect(b).toHaveLength(1); near(b[0]!.from, "2026-12-13T00:00:00Z", 1.5); near(b[0]!.to, "2027-04-13T00:00:00Z", 1.5);
  });
});
describe("the Indian zodiac", () => {
  it("is about 24 degrees behind", () => { expect(ayanamsa(new Date("2000-01-01T12:00:00Z"))).toBeCloseTo(23.853, 2); expect(ayanamsa(new Date("2024-01-01T00:00:00Z"))).toBeCloseTo(24.19, 1); expect(siderealOf(10, new Date("2000-01-01T12:00:00Z"))).toBeCloseTo(346.147, 2); expect(mansionOf(359.9)).toBe(26); });
});
describe("the sky of one night", () => {
  it("in Warsaw at Christmas 2026", () => { const n = nightSky(52.23, 21.01, new Date("2026-12-25T12:00:00Z"))!; near(n.sunset, "2026-12-25T14:28:00Z", 0.01); near(n.sunrise, "2026-12-26T06:44:00Z", 0.01); expect(n.seen.map((x) => x.body)).toContain("Jupiter"); expect(n.seen.every((x) => x.alt > 3 && x.from <= x.best && x.best <= x.to)).toBe(true); });
  it("belongs to the evening before when it is already night", () => { const n = nightSky(52.23, 21.01, new Date("2026-12-26T01:00:00Z"))!; near(n.sunset, "2026-12-25T14:28:00Z", 0.01); });
  it("has no night where the Sun does not set", () => expect(nightSky(69.65, 18.95, new Date("2026-06-20T12:00:00Z"))).toBeNull());
});
it("finds the planets that touch a chart", () => { const t = touches({ sun: 0 }, new Date("2027-03-20T20:30:00Z")); expect(t.some((x) => x.body === "Sun" && x.point === "sun" && x.angle === 0 && x.off < 0.1)).toBe(true); });
