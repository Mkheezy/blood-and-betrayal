import { writeFile } from "node:fs/promises";
import { records, people, photos } from "../lib/catalog.js";
import { holdings, galleryClaims } from "./exhibition-records.mjs";
import {
  floorPhotoUses,
  museumAudio,
  tourCases,
  tourClaims,
  tourPhotos,
  tourSources,
} from "./tour-records.mjs";
const esc = (s) =>
  s == null ? "NULL" : "'" + String(s).replaceAll("'", "''") + "'";
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const sql = [
  "-- Research seeds enter the private workflow. No publication or approval is granted.",
  "begin;",
];
function add(table, row) {
  sql.push(
    "insert into public." +
      table +
      " (" +
      Object.keys(row).join(",") +
      ") values (" +
      Object.values(row).map(esc).join(",") +
      ") on conflict do nothing;",
  );
}
for (const [i, r] of records.entries()) {
  const sid = "source-" + r.id;
  add("sources", {
    id: sid,
    title: r.source,
    url: r.url,
    tier: r.url.includes("gov.za") || r.url.includes("saflii") ? 1 : 2,
  });
  add("cases", { ...r, sort_order: i });
  add("institutions", { id: slug(r.institution), name: r.institution });
  add("administrations", {
    id: slug(r.administration),
    name: r.administration,
  });
  add("relationships", {
    id: r.id + "-context",
    case_id: r.id,
    institution_id: slug(r.institution),
    relation_type: "Institutional context",
    period: r.date,
    description: r.body,
    source_id: sid,
    verification_status: "Source identified",
    legal_context: r.category,
  });
  add("historical_events", {
    id: r.id,
    case_id: r.id,
    event_date: r.date,
    description: r.title,
    source_id: sid,
  });
  const statements = r.body.match(/[^.!?]+[.!?](?:\s|$)|[^.!?]+$/g) || [];
  for (const [n, text] of statements.entries()) {
    const cid = r.id + "-" + (n + 1);
    add("claims", {
      id: cid,
      case_id: r.id,
      statement: text.trim(),
      event_date: r.date,
      attribution: r.source,
    });
    add("claim_sources", { claim_id: cid, source_id: sid });
  }
}
for (const p of people) {
  const id = slug(p.name);
  add("victims", {
    id,
    name: p.name,
    birth: p.birth,
    date: p.date,
    job: p.job,
    province: p.province,
    bio: p.bio,
    url: p.url,
    case_id: p.caseId,
  });
  add("case_victims", { case_id: p.caseId, victim_id: id });
}
for (const p of Object.values(photos)) {
  add("media_assets", {
    id: p.id,
    caption: p.caption,
    photographer: p.credit,
    source_url: p.source,
    alt: p.caption,
    consent: "Documentary file. See source record.",
  });
  add("media_permissions", {
    id: p.id + "-license",
    asset_id: p.id,
    licence: p.license,
    terms_url: p.terms,
  });
}
for (const p of holdings) {
  add("media_assets", {
    id: p.id,
    caption: p.caption,
    photographer: p.credit,
    source_url: p.source,
    event_date: p.date,
    alt: p.caption,
    sensitive: Boolean(p.warning),
    warning: p.warning || null,
    consent:
      "Public documentary collection. See the original publication and licence.",
  });
  add("media_permissions", {
    id: p.id + "-license",
    asset_id: p.id,
    licence: p.license,
    terms_url: p.terms,
  });
}
const seededSources = new Set(records.map((r) => "source-" + r.id));
for (const claim of galleryClaims) {
  add("claims", {
    id: claim.id,
    case_id: claim.case_id,
    statement: claim.text,
    event_date: claim.event_date,
  });
  for (const source of claim.citations) {
    if (!seededSources.has(source.id)) {
      add("sources", {
        id: source.id,
        title: source.title,
        url: source.url,
        tier: source.url.includes("justice.gov.za") ? 1 : 2,
      });
      seededSources.add(source.id);
    }
    add("claim_sources", {
      claim_id: claim.id,
      source_id: source.id,
      page_reference: source.locator,
    });
  }
}
for (const source of tourSources.values()) {
  add("sources", source);
}
const catalogueIds = new Set(records.map((r) => r.id));
for (const { sourceId, ...record } of tourCases) {
  if (catalogueIds.has(record.id)) continue;
  add("cases", record);
  add("historical_events", {
    id: record.id,
    case_id: record.id,
    event_date: record.date,
    description: record.title,
    source_id: sourceId ?? tourSources.get(record.url).id,
  });
}
for (const claim of tourClaims) {
  add("claims", {
    id: claim.id,
    case_id: claim.case_id,
    statement: claim.text,
    event_date: claim.event_date,
    attribution: claim.citations.map((c) => c.title).join(" / "),
    allegation: Boolean(claim.allegation),
  });
  for (const source of claim.citations) {
    add("claim_sources", { claim_id: claim.id, source_id: source.id });
  }
}
for (const photo of tourPhotos) {
  add("media_assets", {
    id: photo.id,
    caption: photo.caption,
    photographer: photo.photographer || photo.credit,
    copyright_holder: photo.copyrightHolder,
    source_url: photo.source,
    location: photo.location,
    event_date: photo.date,
    alt: photo.alt,
    consent: photo.consent,
    sensitive: Boolean(photo.warning),
    warning: photo.warning,
  });
  add("media_permissions", {
    id: photo.id + "-license",
    asset_id: photo.id,
    licence: photo.license,
    terms_url: photo.terms,
  });
  if (photo.plateId)
    addPhotoProvenance(photo, photo.id, { plate_id: photo.plateId });
}
for (const track of museumAudio) {
  add("media_assets", {
    id: track.id,
    caption: track.title,
    copyright_holder: track.credit,
    source_url: track.source,
    alt: track.transcript,
  });
  add("media_permissions", {
    id: track.id + ":license",
    asset_id: track.id,
    licence: track.license,
    terms_url: track.terms,
  });
}
for (const use of floorPhotoUses) {
  addPhotoProvenance(use, use.mediaId, {
    floor_id: use.floorId,
    station_id: use.stationId,
    paired_case_id: use.pairedCaseId,
  });
}

function addPhotoProvenance(photo, assetId, placement) {
  add("evidence_documents", {
    id: photo.id + ":provenance",
    title: photo.title,
    case_id: photo.caseId,
    source_id: photo.sourceId,
    annotations: JSON.stringify([
      {
        media_asset_id: assetId,
        ...placement,
        file: photo.file,
        sha256: photo.sha256,
        original_credit: photo.originalCredit ?? photo.credit,
        original_caption_reference:
          photo.originalCaptionReference ?? photo.source,
        date_label: photo.dateLabel,
        capture_date: photo.date,
        publication_date: photo.publicationDate,
        licence: photo.license,
        terms_url: photo.terms,
      },
    ]),
  });
}
sql.push("commit;");
await writeFile("supabase/seed.sql", sql.join("\n") + "\n");
