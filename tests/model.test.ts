import { rooms } from "../lib/museum";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { caseReadings, exhibits, sourceNote } from "../lib/interpretation";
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
  it("places every case on the physical museum walk exactly once", () => {
    const caseIds = rooms.flatMap((room) => (room.caseId ? [room.caseId] : []));
    expect(caseIds.toSorted()).toEqual(
      records.map((record) => record.id).toSorted(),
    );
    expect(new Set(rooms.map((room) => room.id)).size).toBe(rooms.length);
  });
  it("links every person and attributed case claim", () => {
    for (const p of people) expect(caseById(p.caseId)).toBeDefined();
    for (const r of records) {
      expect(citations(r).length).toBeGreaterThan(0);
      for (const c of citations(r)) expect(c.url).toMatch(/^https:/);
      if (r.photo) expect(photos[r.photo]).toBeDefined();
    }
  });
  it("provides a sourced museum reading for every case", () => {
    for (const r of records) {
      const passages = caseReadings[r.id].sections;
      const length = passages
        .map((p) => p.text)
        .join(" ")
        .trim()
        .split(/\s+/).length;
      expect(length).toBeGreaterThanOrEqual(260);
      expect(length).toBeLessThanOrEqual(340);
      for (const section of passages) {
        expect(section.refs.length).toBeGreaterThan(0);
        for (const ref of section.refs)
          expect(sourceNote(ref, r.id).url).toMatch(/^https:/);
      }
    }
  });
  it("preserves each acquired photograph and its publication record", () => {
    for (const work of exhibits) {
      expect(caseById(work.caseId)).toBeDefined();
      const original = readFileSync("public/collection/" + work.id + ".jpg");
      expect(createHash("sha256").update(original).digest("hex")).toBe(
        work.sha256,
      );
      expect(work.originalCaption).toBeTruthy();
      expect(work.terms).toMatch(/^https:/);
    }
  });
  it("counts local calendar days and freezes closed intervals", () => {
    expect(dayCount("2024-07-10", new Date("2024-07-10T22:03:00Z"))).toBe(1);
    expect(dayCount("2024-07-10", new Date(), "2024-07-12")).toBe(2);
  });
});
