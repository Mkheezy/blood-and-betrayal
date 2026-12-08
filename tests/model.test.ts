import soundGuides from "../lib/museum-audio.json";
import { museumFloors, museumRooms } from "../lib/museum-floors";
import { tourWorks } from "../lib/tour";
import { topicRooms } from "../lib/topic-rooms";
import roomViewpoints from "../lib/room-viewpoints.json";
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
  it("links the upper floor pairs to their own hall cameras and complete sourced exhibits", () => {
    expect(museumFloors.map((floor) => floor.number)).toEqual([1, 2, 3]);
    expect(museumFloors[0].works.map((work) => work.id)).toEqual(
      tourWorks.map((work) => work.id),
    );
    expect(museumFloors[0].rooms.map((room) => room.id)).toEqual(
      topicRooms.map((room) => room.id),
    );
    expect(museumFloors[1].works.map((work) => work.id)).toEqual([
      "biko",
      "mido-macia",
      "pebco-three",
      "collins-khosa",
    ]);
    expect(museumFloors[2].works.map((work) => work.id)).toEqual([
      "sharpeville",
      "mthokozisi-ntumba",
    ]);
    const allIds = museumRooms.map((room) => room.id);
    expect(new Set(allIds).size).toBe(14);
    for (const floor of museumFloors) {
      expect(floor.rooms.map((room) => room.id)).toEqual(
        floor.works.map((work) => work.id),
      );
      const entrance =
        floor.number === 1 ? "entrance" : "floor-" + floor.number;
      for (const suffix of ["", "-small"]) {
        for (const [i, id] of [
          entrance,
          ...floor.works.map((work) => work.id),
        ].entries()) {
          const key = id + suffix;
          const view = (
            viewpoints as Record<
              string,
              {
                size: number[];
                hotspots: { index: number }[];
                lift?: number[][][];
                plaques?: { index: number }[];
              }
            >
          )[key];
          expect(view?.size.length, key).toBe(2);
          if (i) {
            expect(
              view.plaques?.some((hit) => hit.index === i - 1),
              key + " active plaque",
            ).toBe(true);
            expect(
              view.hotspots.some((hit) => hit.index === i - 1),
              key,
            ).toBe(true);
          } else
            expect(
              view.lift?.some((polygon) => polygon.length >= 3),
              key,
            ).toBe(true);
          const image = readFileSync("public/tour/views/" + key + ".webp");
          expect(image.toString("ascii", 8, 12), key).toBe("WEBP");
        }
      }
    }
  });
  it("gives every room distinct photographic works and an individually sourced story for each station", () => {
    expect(topicRooms.map((room) => room.id)).toEqual(
      tourWorks.map((work) => work.id),
    );
    const stories = new Set<string>();
    for (const room of museumRooms) {
      const ids = room.stations.map((station) => station.id);
      expect(new Set(ids).size, room.id).toBe(ids.length);
      expect(ids).not.toContain("overview");
      const photos = new Set<string>();
      for (const station of room.stations) {
        expect(station.title.trim()).toBeTruthy();
        const body = station.body.trim();
        expect(body, station.id).toMatch(/\S/);
        expect(stories.has(body), room.id + "/" + station.id).toBe(false);
        stories.add(body);
        expect(station.sources.length, station.id).toBeGreaterThan(0);
        for (const source of station.sources) {
          expect(source.title.trim()).toBeTruthy();
          expect(source.url).toMatch(/^https:\/\//);
        }
        if (!station.image) continue;
        expect(station.caption?.trim()).toBeTruthy();
        expect(station.credit?.trim()).toBeTruthy();
        expect(station.license?.trim()).toBeTruthy();
        expect(station.photoSource).toMatch(/^https:\/\//);
        const file = readFileSync("public" + station.image);
        expect(file.byteLength).toBeGreaterThan(1000);
        photos.add(createHash("sha256").update(file).digest("hex"));
      }
      expect(photos.size, room.id).toBeGreaterThanOrEqual(
        topicRooms.some((r) => r.id === room.id) ? 3 : 2,
      );
    }
  });
  it("provides a local recording and a sourced transcript in every room", () => {
    expect(Object.keys(soundGuides).sort()).toEqual(
      museumRooms.map((r) => r.id).sort(),
    );
    for (const guide of Object.values(soundGuides)) {
      expect(guide.transcript.length).toBeGreaterThan(100);
      expect(guide.sources.length).toBeGreaterThan(0);
      const tracks =
        "documentary" in guide ? [guide.id, guide.documentary.id] : [guide.id];
      for (const track of tracks)
        expect(
          readFileSync("public/audio/" + track + ".mp3").length,
        ).toBeGreaterThan(1000);
    }
    expect(readFileSync("public/audio/senzeni-na.mp3").length).toBeGreaterThan(
      1000,
    );
    for (const floor of museumFloors) {
      for (const suffix of ["", "-small"]) {
        const id = "lift-" + floor.number + suffix;
        expect(
          (viewpoints as Record<string, { lift?: unknown[] }>)[id]?.lift
            ?.length,
        ).toBeGreaterThan(0);
        expect(
          readFileSync("public/tour/views/" + id + ".webp").length,
        ).toBeGreaterThan(1000);
      }
    }
    for (const room of topicRooms)
      expect(
        room.stations.find((s) => s.comparison)?.comparison?.earlier.title,
        room.id,
      ).toBeTruthy();
  });
  it("ships separate desktop and phone overview cameras for every room", () => {
    const images = new Set<string>();
    for (const room of museumRooms) {
      for (const suffix of ["", "-small"]) {
        const view = (
          roomViewpoints as Record<
            string,
            {
              size: number[];
              hotspots: { index: number; polygon: number[][] }[];
              plaques?: { index: number; polygon: number[][] }[];
            }
          >
        )[room.id + suffix];
        expect(view?.size.length).toBe(2);
        expect(view.hotspots.some((spot) => spot.index === 0)).toBe(true);
        expect(view.plaques?.length, room.id + suffix).toBeGreaterThan(0);
        for (const spot of [...view.hotspots, ...(view.plaques || [])]) {
          expect(room.stations[spot.index]).toBeDefined();
          expect(spot.polygon.length).toBeGreaterThanOrEqual(3);
          for (const [x, y] of spot.polygon) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(1);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(1);
          }
        }
        const file = readFileSync(
          "public/rooms/views/" + room.id + suffix + ".webp",
        );
        expect(file.toString("ascii", 0, 4)).toBe("RIFF");
        expect(file.toString("ascii", 8, 12)).toBe("WEBP");
        expect(file.byteLength).toBeGreaterThan(1000);
        images.add(createHash("sha256").update(file).digest("hex"));
      }
    }
    expect(images.size).toBe(museumRooms.length * 2);
  });
  it("provides a photographic doorway camera and a selectable exit for every room and phone", () => {
    const views = roomViewpoints as unknown as Record<
      string,
      { size: number[]; door: { polygon: number[][] } | null }
    >;
    for (const { id } of museumRooms) {
      for (const suffix of ["", "-small"]) {
        const key = id + "-exit" + suffix;
        const view = views[key];
        expect(view?.size, key).toEqual(views[id + suffix].size);
        const polygon = view.door?.polygon;
        expect(polygon?.length, key).toBeGreaterThanOrEqual(3);
        for (const [x, y] of polygon!) {
          expect(x, key).toBeGreaterThanOrEqual(0);
          expect(x, key).toBeLessThanOrEqual(1);
          expect(y, key).toBeGreaterThanOrEqual(0);
          expect(y, key).toBeLessThanOrEqual(1);
        }
        const camera = readFileSync("public/rooms/views/" + key + ".webp");
        expect(camera.toString("ascii", 8, 12), key).toBe("WEBP");
        expect(camera.byteLength).toBeGreaterThan(1000);
      }
    }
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
