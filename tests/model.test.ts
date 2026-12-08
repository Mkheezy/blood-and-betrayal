import { describe, it, expect } from "vitest";
import {
  records,
  photos,
  citations,
  people,
  dayCount,
  caseById,
} from "../lib/model";
describe("edition integrity", () => {
  it("links every person and attributed case claim", () => {
    for (const p of people) expect(caseById(p.caseId)).toBeDefined();
    for (const r of records) {
      expect(citations(r).length).toBeGreaterThan(0);
      for (const c of citations(r)) expect(c.url).toMatch(/^https:/);
      if (r.photo) expect(photos[r.photo]).toBeDefined();
    }
  });
  it("counts local calendar days and freezes closed intervals", () => {
    expect(dayCount("2024-07-10", new Date("2024-07-10T22:03:00Z"))).toBe(1);
    expect(dayCount("2024-07-10", new Date(), "2024-07-12")).toBe(2);
  });
});
