import { describe, expect, it } from "vitest";
import { computeChart, nextIngress } from "../src/index.js";

describe("computeChart", () => {
  // Reference: J2000.0 epoch, 2000-01-01 12:00 UTC, Greenwich.
  // Published ephemeris: Sun ≈ 280.4° (Capricorn 10°), Venus ≈ 241.6° (Sagittarius 1.6°), Moon ≈ 223.3° (Scorpio 13°).
  const c = computeChart({ date: "2000-01-01", time: "12:00", timeZone: "UTC", latitude: 51.4779, longitude: 0 });

  it("places the Sun in Capricorn", () => {
    expect(c.sun.sign).toBe("capricorn");
    expect(c.sun.longitude).toBeCloseTo(280.4, 0);
  });
  it("places Venus in Sagittarius", () => {
    expect(c.venus.sign).toBe("sagittarius");
    expect(c.venus.degree).toBeGreaterThan(0.5);
    expect(c.venus.degree).toBeLessThan(2.5);
  });
  it("places the Moon in Scorpio", () => {
    expect(c.moon.sign).toBe("scorpio");
  });
  it("places Mercury in Capricorn and Mars in Aquarius", () => {
    // J2000: Mercury ≈ 271.9°, Mars ≈ 328°.
    expect(c.mercury?.sign).toBe("capricorn");
    expect(c.mars?.sign).toBe("aquarius");
    expect(c.mars!.longitude).toBeCloseTo(328, 0);
  });
  it("computes an Ascendant when time is known", () => {
    expect(c.ascendant).not.toBeNull();
  });
  it("omits the Ascendant when time is unknown", () => {
    const u = computeChart({ date: "2000-01-01", timeZone: "UTC", latitude: 51.4779, longitude: 0 });
    expect(u.ascendant).toBeNull();
    expect(u.timeKnown).toBe(false);
  });
});

describe("nextIngress", () => {
  it("finds the next Venus sign change within a few months", () => {
    const r = nextIngress("Venus", new Date("2026-12-14T00:00:00Z"));
    expect(r).not.toBeNull();
    expect(Math.round(r!.longitude) % 30 === 0 || Math.round(r!.longitude) % 30 === 30).toBe(true);
  });
});
