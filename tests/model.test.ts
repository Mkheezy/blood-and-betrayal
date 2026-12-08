import { tourWorks } from "../lib/tour";
import viewpoints from "../lib/tour-viewpoints.json";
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
  it("places each post-1994 print and its sourced account on one museum floor", () => {
    const ids = tourWorks.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "marikana",
        "fees-must-fall",
        "thembisa-hospital",
        "esidimeni",
        "usindiso",
        "kwathema-2019",
      ]),
    );
    for (const [i, work] of tourWorks.entries()) {
      expect(Number(work.year)).toBeGreaterThan(1994);
      expect(
        work.paragraphs.join(" ").split(/\s+/).length,
      ).toBeGreaterThanOrEqual(255);
      expect(work.sources.length).toBeGreaterThan(0);
      expect(work.photoSource).toMatch(/^https:/);
      expect(readFileSync("public" + work.image).byteLength).toBeGreaterThan(
        1000,
      );
      for (const suffix of ["", "-small"]) {
        const v = viewpoints[(work.id + suffix) as keyof typeof viewpoints];
        expect(v.hotspots.some((h) => h.index === i)).toBe(true);
        expect(
          readFileSync("public/tour/views/" + work.id + suffix + ".webp")
            .byteLength,
        ).toBeGreaterThan(1000);
      }
    }
    expect(tourWorks[0].image).toBe("/tour/marikana.png");
    expect(tourWorks[0].comparison?.title).toContain("Sharpeville");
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
