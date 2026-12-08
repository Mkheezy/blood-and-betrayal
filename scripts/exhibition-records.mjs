import { readFile } from "node:fs/promises";
import { records, photos } from "../lib/catalog.js";

async function json(filename) {
  return JSON.parse(
    await readFile(new URL("../lib/" + filename, import.meta.url), "utf8"),
  );
}
export const [holdings, sources, readings] = await Promise.all([
  json("exhibit-media.json"),
  json("curatorial-sources.json"),
  json("case-readings.json"),
]);
export const galleryClaims = records.flatMap((record) =>
  readings[record.id].sections.map((section, index) => ({
    id: record.id + "-reading-" + (index + 1),
    case_id: record.id,
    text: section.text,
    event_date: record.date,
    citations: section.refs.map((ref) => {
      if (ref === "case")
        return {
          id: "source-" + record.id,
          title: record.source,
          url: record.url,
          locator: record.date,
        };
      if (sources[ref]) return { id: "reader-" + ref, ...sources[ref] };
      const photo = photos[ref];
      return {
        id: "photo-" + ref,
        title: photo.caption,
        url: photo.source,
        locator: photo.credit,
      };
    }),
  })),
);
