import readings from "./case-readings.json";
import catalogue from "./curatorial-sources.json";
import archiveMedia from "./exhibit-media.json";
import { caseById, photos } from "./model";

export const caseReadings: Record<string, (typeof readings)["marikana"]> =
  readings;
export const exhibits = archiveMedia;
export type CollectionSource = (typeof catalogue)["families"];
export function sourceNote(ref: string, caseId: string): CollectionSource {
  if (ref === "case") {
    const r = caseById(caseId)!;
    return {
      title: r.title,
      publisher: r.source,
      locator: "Case source · " + r.date,
      url: r.url,
    };
  }
  const known = (catalogue as Record<string, CollectionSource>)[ref];
  if (known) return known;
  const photo = photos[ref];
  if (!photo) throw new Error("Missing collection source: " + ref);
  return {
    title: photo.caption,
    publisher: photo.credit,
    locator: photo.license + " · photograph and catalogue record",
    url: photo.source,
  };
}
export const galleryRoomFor = (id: string) =>
  ({
    marikana: "marikana",
    esidimeni: "life-esidimeni",
    deokaran: "babita-deokaran",
    sharpeville: "sharpeville",
    election: "transition",
    passes: "before",
  })[id] ?? "public-record";
