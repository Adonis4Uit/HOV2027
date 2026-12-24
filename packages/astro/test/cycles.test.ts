import { describe, expect, it } from "vitest";
import { chineseNewYear, chineseSign, chiron, lilith, longitudeOf, saturnReturns, venusReturns, voidMoons } from "../src/cycles";

const iso = (d: Date) => d.toISOString().slice(0, 10);
describe("cycles", () => {
  it("knows the Chinese new years", () => {
    for (const d of ["1965-02-02", "1977-02-18", "1979-01-28", "1984-02-02", "1985-02-20", "1990-01-27", "1996-02-19", "2000-02-05", "2020-01-25", "2024-02-10", "2026-02-17", "2033-01-31"]) expect(iso(chineseNewYear(Number(d.slice(0, 4))))).toBe(d);
    expect(chineseSign("1984-11-24")).toMatchObject({ animal: 0, element: 0, yang: true });
    expect(chineseSign("1977-10-19")).toMatchObject({ animal: 5, element: 1, yang: false });
    expect(chineseSign("1990-01-20")).toMatchObject({ year: 1989, animal: 5, element: 2 });
  });
  it("follows Chiron and Lilith", () => {
    expect(chiron(new Date("1977-11-01T00:00Z"))!).toBeCloseTo(33.2, 0);
    expect(Math.floor(chiron(new Date("2018-04-18T12:00Z"))! / 30)).toBe(0);
    expect(Math.floor(chiron(new Date("2018-04-16T12:00Z"))! / 30)).toBe(11);
    expect(chiron(new Date("1900-01-01"))).toBeNull();
    // Mean Lilith, 1 January 2000: 23° Sagittarius.
    expect(lilith(new Date("2000-01-01T12:00Z"))).toBeCloseTo(263.35, 1);
  });
  it("finds the returns of Saturn and Venus", () => {
    const b = new Date("1990-03-15T09:00Z"), r = saturnReturns(b, longitudeOf("Saturn", b));
    expect(r.length).toBe(3);
    expect(iso(r[0]!.exact[0]!)).toBe("2020-01-17");
    const now = new Date("2026-12-24T20:00Z"), v = venusReturns(longitudeOf("Venus", b), now);
    expect(v.last.from <= now && v.next.from > now).toBe(true);
    expect(Math.abs(longitudeOf("Venus", v.next.from) - longitudeOf("Venus", b))).toBeLessThan(0.01);
  });
  it("finds the hours of the void Moon", () => {
    const l = voidMoons(new Date("2026-01-01T00:00Z"), 28);
    expect(l.length).toBeGreaterThanOrEqual(12);
    // 2 January 2026: square to Neptune at 12:23 UTC, into Cancer at 13:09.
    expect(l[0]!.from.toISOString().slice(0, 15)).toBe("2026-01-02T12:2");
    for (const x of l) { expect(x.to.getTime()).toBeGreaterThanOrEqual(x.from.getTime()); expect(Math.floor(longitudeOf("Moon", new Date(x.to.getTime() + 60_000)) / 30)).toBe(x.into); }
  });
});
