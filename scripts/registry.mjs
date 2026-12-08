import { writeFile, mkdir, readFile } from "node:fs/promises";
import { photos, records, people, memorialSources } from "../lib/catalog.js";
import { holdings, sources, galleryClaims } from "./exhibition-records.mjs";
import {
  floorPhotoUses,
  museumAudio,
  tourClaims,
  tourPhotos,
  tourSources,
} from "./tour-records.mjs";
await mkdir("docs/registries", { recursive: true });
const details = JSON.parse(await readFile("lib/media-details.json", "utf8"));
const museumSources = JSON.parse(
  await readFile("lib/museum-sources.json", "utf8"),
);
const sourceRegistry = Array.from(
  new Set([
    ...Object.values(memorialSources)
      .flat()
      .map((ref) => ref.url),
    ...records.map((r) => r.url),
    ...Object.values(sources).map((s) => s.url),
    ...holdings.map((p) => p.source),
    ...people.map((p) => p.url),
    ...Object.values(museumSources)
      .flat()
      .map((s) => s.url),
    ...Object.values(photos).map((p) => p.source),
    ...tourSources.keys(),
    ...museumAudio.flatMap((a) => [a.source, a.terms]),
    ...tourPhotos.map((photo) => photo.originalFile).filter(Boolean),
  ]),
);
await writeFile(
  "docs/registries/sources.json",
  JSON.stringify(sourceRegistry, null, 2) + "\n",
);
await writeFile(
  "docs/registries/media-rights.json",
  JSON.stringify(
    [
      ...Object.values(photos).map((p) => ({
        ...p,
        ...details[p.id],
        originalCaptionReference: p.source,
        copyrightHolder: details[p.id].holder,
        originalCredit: p.credit,
        alt: p.caption,
        usage: "Non-graphic exhibition view and licensed thumbnail",
        consent:
          "Documentary collection; no individual portrait consent claimed",
        sensitivity: "Non-graphic",
        rightsReview: "Licence identified in original file record",
        humanEditorialApproval: "Pending production review",
      })),
      ...holdings.map((p) => ({
        ...p,
        originalCaptionReference: p.source,
        originalCredit: p.credit,
        alt: p.caption,
        usage: p.presentation,
        consent:
          "Public documentary collection. Individual consent is not asserted.",
        rightsReview:
          "Reuse licence documented in the original publisher or collection record",
        humanEditorialApproval: "Pending production review",
      })),
      ...tourPhotos,
      ...museumAudio,
      {
        id: "entrance-architecture",
        type: "Virtual exhibition scenery",
        files: [
          "/museum/entrance-architecture.webp",
          "/museum/entrance-architecture-small.webp",
        ],
        credit:
          "AI-generated virtual architecture commissioned for Blood & Betrayal",
        usage:
          "Fictional empty limestone entrance. Each documentary print is displayed separately with its own credit and licence.",
        peopleDepicted: false,
      },
    ].map((photo) => {
      const placements = floorPhotoUses.filter(
        (use) => use.mediaId === photo.id,
      );
      return placements.length
        ? { ...photo, floorExhibitions: placements }
        : photo;
    }),
    null,
    2,
  ) + "\n",
);
const citedClaims = records.flatMap((r) =>
  (r.body.match(/[^.!?]+[.!?](?:\s|$)|[^.!?]+$/g) || []).map((text, i) => ({
    id: r.id + "-" + (i + 1),
    case_id: r.id,
    text: text.trim(),
    event_date: r.date,
    source: r.url,
    source_publisher: r.source,
  })),
);
const biographicalClaims = people.flatMap((p) =>
  (p.bio.match(/[^.!?]+[.!?](?:\s|$)|[^.!?]+$/g) || []).map((text, i) => ({
    id: p.name.toLowerCase().replaceAll(" ", "-") + "-bio-" + (i + 1),
    case_id: p.caseId,
    text: text.trim(),
    source: p.url,
    ...(memorialSources[p.name]
      ? { sources: [p.url, ...memorialSources[p.name].map((s) => s.url)] }
      : {}),
  })),
);
await writeFile(
  "docs/registries/claims.json",
  JSON.stringify(
    [...citedClaims, ...biographicalClaims, ...galleryClaims, ...tourClaims],
    null,
    2,
  ) + "\n",
);
