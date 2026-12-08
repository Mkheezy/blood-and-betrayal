import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { photos, records } from "../lib/catalog.js";
import { galleryClaims, holdings } from "./exhibition-records.mjs";

const lib = new URL("../lib/", import.meta.url);
const assets = new URL("../public/", import.meta.url);
const ccByNd = "https://creativecommons.org/licenses/by-nd/4.0/";

// The numbers refer to the sources in each reading, in their printed order.
const notes = {
  usindiso: {
    institution: "City of Johannesburg",
    administration: "Ramaphosa administration",
    category: "Housing and a building fire",
    references: [[1, 4], [2, 3, "photo"], [4], [5]],
    periods: [
      "31 August 2023",
      "1954–2023",
      "August 2023–December 2024",
      "September 2025",
    ],
    photo: {
      photographer: "Bobbyshabangu",
      originalCredit: "Bobbyshabangu",
      copyrightHolder: "Bobbyshabangu",
      date: "1 September 2023",
      location: "80 Albert Street, Marshalltown, Johannesburg",
      originalCaption: "Johannesburg Fire Disaster building 1",
      originalFile:
        "https://upload.wikimedia.org/wikipedia/commons/9/95/Fire_disaster_building1.jpg",
      terms: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  "fees-must-fall": {
    institution: "Tshwane University of Technology",
    administration: "Zuma administration",
    category: "Student protest",
    references: [[1, 5], [1, 2], [3, 4], [5]],
    periods: [
      "October 2016",
      "20–21 October 2016",
      "21–22 October 2016",
      "27 October 2016",
    ],
    photo: {
      photographer: "Ashraf Hendricks",
      date: "4 October 2016",
      location: "University of Cape Town, Cape Town",
      originalCaption: "#FeesMustFall protester addresses a crowd at UCT",
      originalFile:
        "https://groundup.org.za/media/_versions/images/Gallery/UCT_ShutDown-4328HR_enlarged.jpg",
      terms: ccByNd,
    },
  },
  "thembisa-hospital": {
    institution: "Tembisa Provincial Tertiary Hospital",
    administration: "Ramaphosa administration",
    category: "Patient care and official findings",
    references: [[1], [1], [1], [1, 2], [1, 3, 4]],
    periods: [
      "23 June 2020",
      "24–29 June 2020 and subsequent petition",
      "June 2020 and 27 January 2021",
      "June 2020 and January 2021",
      "2020–2025",
    ],
    allegations: [5],
    photo: {
      date: null,
      location: "Gate 3, Tembisa Hospital, Gauteng",
      sourceDateNote:
        "Capture date unknown. SAnews published this version on 28 September 2026.",
      originalCaption: null,
      originalFile:
        "https://www.sanews.gov.za/sites/default/files/images/news_story_template/202609/tembisa-hospital.jpg",
      terms: "https://www.sanews.gov.za/content/user-policy",
    },
  },
  "kwathema-2019": {
    institution: "South African Police Service",
    administration: "Ramaphosa administration",
    category: "Xenophobic violence",
    references: [[1], [1], [1], [2]],
    periods: [
      "4 September 2019",
      "4 September 2019",
      "September 2019",
      "September 2019",
    ],
    allegations: [2, 3],
    photo: {
      photographer: "Kimberly Mutandiro",
      originalCredit: "Photo: Kimberly Mutandiro",
      date: "4 September 2019",
      location: "White City, KwaThema, Springs",
      originalCaption:
        "A man lies dead under a silver wrapper in White City Section of Kwathema township.",
      originalFile:
        "https://groundup.org.za/media/uploads/images/photographers/Kimberly%20Mutandiro/Springs1-KM-20190905.jpg",
      terms: ccByNd,
      warning:
        "This photograph shows the covered body of a man killed in KwaThema.",
    },
  },
};

const files = (await readdir(lib))
  .filter((name) => /^tour-.*\.json$/.test(name))
  .sort();
const documents = new Map(
  await Promise.all(
    files.map(async (name) => [
      name,
      JSON.parse(await readFile(new URL(name, lib), "utf8")),
    ]),
  ),
);
export const tourReadings = [...documents.values()]
  .flat()
  .filter(
    (work) => Array.isArray(work.paragraphs) && Array.isArray(work.sources),
  );
export const tourClaims = [];
export const tourPhotos = [];
export const tourSources = new Map();
export const tourCases = [];

const knownPublicationDates = new Map([
  [
    "https://www.gov.za/news/media-statements/independent-police-investigative-directorate-secures-conviction-mido-macia",
    "2015-08-25",
  ],
  [
    "https://www.sanews.gov.za/south-africa/government-welcomes-sentencing-mido-macia-trial",
    "2015-11-12",
  ],
  [
    "https://groundup.org.za/article/bystander-killed-wits-student-protests/",
    "2021-03-10",
  ],
  [
    "https://www.timeslive.co.za/news/south-africa/2025-03-10-mediation-process-with-cops-in-ntumba-case-to-start-in-april/",
    "2025-03-10",
  ],
  [
    "https://www.sanews.gov.za/south-africa/tembisa-hospital-freezing-order-granted-against-officials",
    "2026-09-28",
  ],
  [
    "https://groundup.org.za/article/fathers-heartbreaking-15-month-search-for-babys-lost-body-after-marshalltown-fire/",
    "2024-12-04",
  ],
  [
    "https://groundup.org.za/article/two-years-later-joburgs-inner-city-buildings-at-risk-of-another-usindiso-inferno/",
    "2025-09-02",
  ],
]);

function cite({ title, url, publicationDate }) {
  if (!tourSources.has(url)) {
    const id =
      "tour-source-" +
      createHash("sha256").update(url).digest("hex").slice(0, 16);
    const host = new URL(url).hostname;
    const official =
      host === "healthombud.org.za" ||
      host === "www.gov.za" ||
      host === "www.justice.gov.za";
    const tier = host === "num.org.za" ? 3 : official ? 1 : 2;
    const dated = title.match(
      /(\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4})$/,
    );
    const titleDate = dated
      ? new Date(dated[1] + " 00:00:00 GMT").toISOString().slice(0, 10)
      : null;
    const publication_date =
      publicationDate === undefined
        ? (knownPublicationDates.get(url) ?? titleDate)
        : publicationDate;
    tourSources.set(url, { id, url, title, tier, publication_date });
  }
  const registered = tourSources.get(url);
  if (publicationDate && !registered.publication_date)
    registered.publication_date = publicationDate;
  return registered;
}

async function addPhoto(work, photoId, photo, registerSource = cite) {
  const terms = photo.terms || work.terms || work.photoSource;
  const sha256 =
    photo.sha256 ??
    createHash("sha256")
      .update(await readFile(new URL(work.image.slice(1), assets)))
      .digest("hex");
  tourPhotos.push({
    id: photoId,
    caseId: work.id,
    file: work.image,
    title: work.title,
    caption: work.caption,
    alt: work.caption,
    originalCaptionReference: work.photoSource,
    originalCredit: work.credit,
    credit: work.credit,
    license: work.license,
    source: work.photoSource,
    terms,
    sha256,
    usage: "Full-frame photograph on the museum wall and in the reading panel",
    consent:
      "Editorial documentary photograph. See the publisher’s credit and permissions.",
    humanEditorialApproval: "Pending production review",
    ...photo,
  });
  registerSource({ title: work.license, url: terms });
}

for (const work of tourReadings) {
  const entry = notes[work.id] ?? work;
  const sources = work.sources.map(cite);
  const photoCitation = work.photoSource
    ? cite({ title: work.credit + " · " + work.caption, url: work.photoSource })
    : null;
  if (!sources.length) throw Error("Missing reading sources for " + work.id);
  const groups = entry.references;
  if (groups && groups.length !== work.paragraphs.length) {
    throw Error("Update the paragraph references for " + work.id);
  }
  for (const [i, text] of work.paragraphs.entries()) {
    const citations = groups
      ? groups[i].map((n) => (n === "photo" ? photoCitation : sources[n - 1]))
      : sources;
    if (!citations.length || citations.some((s) => !s))
      throw Error("Invalid citation for " + work.id);
    tourClaims.push({
      id: work.id + "-tour-reading-" + (i + 1),
      case_id: work.id,
      text,
      event_date: entry.periods?.[i] ?? work.date,
      allegation: entry.allegations?.includes(i + 1) ?? false,
      citations,
      citationScope: groups ? "Paragraph" : "Reading bibliography",
    });
  }
  const photoId = "tour-" + work.id + "-photo";
  if (work.image && work.photoSource)
    await addPhoto(work, photoId, entry.photo || {});
  tourCases.push({
    id: work.id,
    title: work.title,
    date: work.date,
    era: entry.era ?? (Number(work.year) >= 1994 ? "Democratic" : "Apartheid"),
    institution: entry.institution ?? "See source record",
    administration: entry.administration ?? "See source record",
    category: entry.category ?? "Documentary exhibition",
    body: work.paragraphs.join("\n\n"),
    url: sources[0].url,
    source: sources[0].title,
    photo: work.image ? photoId : null,
  });
}

const plate = documents.get("tour-marikana-plate.json");
if (plate) {
  const exhibit = {
    ...plate,
    id: "marikana",
    title: "Marikana Commission of Inquiry, Exhibit I4",
  };
  const citations = plate.sources.map((source) =>
    cite({ ...source, publicationDate: null }),
  );
  const film = cite({
    title: exhibit.title + " · Captain Ryland’s recording, 16 August 2012",
    url: plate.photoSource,
    publicationDate: null,
  });
  await addPhoto(exhibit, "tour-marikana-i4-frame", {
    date: "16 August 2012",
    location: "Marikana, North West",
    originalCaption: null,
    photographer: "Captain Ryland, South African Police Service",
    originalFile: plate.photoSource,
    originalFileSha256:
      "6f270bf6cb400018ed77df0541bb83c5c1a604303a2658dd87215ceb11da605f",
    frameTimestamp: "00:18.240",
    terms: citations[1].url,
    presentation:
      "Full frame from the Commission’s published recording, extracted as a PNG at 00:18.240.",
    usage:
      "Non-commercial informational and reference display under the Department of Justice website terms.",
    warning:
      "The frame shows uniformed officers and people lying on the ground after the shooting.",
    sourceDateNote:
      "The frame does not identify anyone on the ground or establish their condition.",
  });
  tourClaims.push({
    id: "marikana-tour-exhibit-i4",
    case_id: "marikana",
    text: plate.caption,
    event_date: "16 August 2012",
    citations: [film, citations[0]],
    citationScope: "Exhibit I4, 00:18.240",
  });
}

const archiveSources = new Map(
  records.map((record) => [
    record.url,
    { id: "source-" + record.id, title: record.source, url: record.url },
  ]),
);
for (const claim of galleryClaims) {
  for (const source of claim.citations) {
    if (!archiveSources.has(source.url)) archiveSources.set(source.url, source);
  }
}

function roomSource(source) {
  const publicationDate =
    source.publicationDate ?? knownPublicationDates.get(source.url) ?? null;
  const reference = { ...source, publicationDate };
  const registered = tourSources.has(source.url)
    ? cite(reference)
    : (archiveSources.get(source.url) ?? cite(reference));
  return { ...registered, title: source.title };
}

const roomDirectory = new URL("room-plates/", lib);
const roomFiles = (await readdir(roomDirectory))
  .filter((name) => name.endsWith(".json"))
  .sort();
const roomEditions = await Promise.all(
  roomFiles.map(async (filename) => ({
    caseId: filename.slice(0, -5),
    plates: JSON.parse(
      await readFile(new URL(filename, roomDirectory), "utf8"),
    ),
  })),
);
for (const { plates } of roomEditions) {
  for (const plate of plates) {
    const published = /^Published (.+)$/i.exec(plate.date)?.[1];
    if (published) {
      knownPublicationDates.set(
        plate.photoSource,
        new Date(published + " 00:00:00 GMT").toISOString().slice(0, 10),
      );
    }
  }
}
const caseIds = new Set([...records, ...tourCases].map((record) => record.id));
const usedIds = new Set();
const requiredPlateText = [
  "id",
  "title",
  "image",
  "caption",
  "credit",
  "license",
  "photoSource",
  "terms",
  "date",
  "body",
];
for (const { caseId, plates } of roomEditions) {
  if (!caseIds.has(caseId))
    throw Error("Unknown case for room plates: " + caseId);
  for (const plate of plates) {
    const mediaId = "room:" + caseId + ":" + plate.id;
    if (usedIds.has(mediaId)) throw Error("Duplicate room plate: " + mediaId);
    usedIds.add(mediaId);
    if (
      requiredPlateText.some(
        (key) => typeof plate[key] !== "string" || !plate[key].trim(),
      ) ||
      !plate.sources?.length
    ) {
      throw Error("Incomplete room reading or rights: " + mediaId);
    }

    const publishedDate = /^Published (.+)$/i.exec(plate.date)?.[1];
    const captureDate =
      publishedDate || /unknown|uncertain|undated/i.test(plate.date)
        ? null
        : plate.date;
    const publicationDate =
      knownPublicationDates.get(plate.photoSource) ?? null;
    const photoReference = plate.sources.find(
      (source) => source.url === plate.photoSource,
    );
    const source = roomSource({
      title: photoReference?.title || plate.credit + " · " + plate.title,
      url: plate.photoSource,
      publicationDate,
    });
    const citations = new Map();
    for (const reference of plate.sources) {
      const item = roomSource(reference);
      citations.set(item.id, item);
    }
    await addPhoto(
      { ...plate, id: caseId },
      mediaId,
      {
        plateId: plate.id,
        sourceId: source.id,
        date: captureDate,
        dateLabel: plate.date,
        publicationDate,
        ...(plate.id === "usindiso-albert-street"
          ? { warning: plate.caption }
          : {}),
      },
      roomSource,
    );
    tourClaims.push(
      {
        id: mediaId + ":caption",
        case_id: caseId,
        media_id: mediaId,
        text: plate.caption,
        event_date: captureDate,
        citations: [source],
        citationScope: "Photograph and caption",
      },
      {
        id: mediaId + ":reading",
        case_id: caseId,
        media_id: mediaId,
        text: plate.body,
        event_date: plate.passageDate ?? null,
        citations: [...citations.values()],
        citationScope: "Room label",
      },
    );
  }
}

// A comparison can rehang an existing archival print. Its wall label and its
// contextual reading have individual citations even when the file is reused.
const catalogueFiles = await Promise.all(
  Object.values(photos).map(async (photo) => {
    const file = "/media/" + photo.id + ".webp";
    const bytes = await readFile(new URL(file.slice(1), assets));
    return {
      ...photo,
      file,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
  }),
);
const cataloguePhotos = [
  ...catalogueFiles,
  ...holdings.map((p) => ({ ...p, file: "/collection/" + p.id + ".jpg" })),
  ...tourPhotos,
];
const photosByPath = new Map(cataloguePhotos.map((p) => [p.file, p]));
const photosByHash = new Map(
  cataloguePhotos.filter((p) => p.sha256).map((p) => [p.sha256, p]),
);
export const floorPhotoUses = [];
const floorDirectory = new URL("floors/", lib);
const floorEntries = await readdir(floorDirectory).catch((error) => {
  if (error.code === "ENOENT") return [];
  throw error;
});
const floorFiles = floorEntries.filter((name) => name.endsWith(".json")).sort();
const floorContexts = {
  "mido-macia": {
    institution: "South African Police Service",
    administration: "Zuma administration",
    category: "Death in police custody",
    primaryUrl:
      "https://www.gov.za/news/media-statements/independent-police-investigative-directorate-secures-conviction-mido-macia",
  },
  "mthokozisi-ntumba": {
    institution: "South African Police Service",
    administration: "Ramaphosa administration",
    category: "Policing of a student protest",
    primaryUrl:
      "https://groundup.org.za/article/bystander-killed-wits-student-protests/",
  },
};

for (const filename of floorFiles) {
  const floorId = filename.slice(0, -5);
  const rooms = JSON.parse(
    await readFile(new URL(filename, floorDirectory), "utf8"),
  );
  for (const room of rooms) {
    let firstImage = null;
    const bibliography = new Map();
    for (const station of room.stations) {
      const id = "floor:" + floorId + ":" + room.id + ":" + station.id;
      if (usedIds.has(id)) throw Error("Duplicate floor station: " + id);
      usedIds.add(id);
      const citations = new Map();
      for (const reference of station.sources) {
        const item = roomSource(reference);
        citations.set(item.id, item);
        bibliography.set(item.id, item);
      }
      if (!station.body || !citations.size)
        throw Error("Missing sourced reading: " + id);
      let mediaId;
      if (station.image) {
        const sha256 = createHash("sha256")
          .update(await readFile(new URL(station.image.slice(1), assets)))
          .digest("hex");
        const existing =
          photosByPath.get(station.image) ?? photosByHash.get(sha256);
        if (existing?.sha256 && existing.sha256 !== sha256)
          throw Error("Archived photo content changed: " + station.image);
        const license = station.license ?? existing?.license;
        const photoSource = station.photoSource ?? existing?.source;
        const terms = station.terms ?? existing?.terms ?? photoSource;
        const credit = station.credit ?? existing?.credit;
        const caption = station.caption ?? existing?.caption;
        if (!license || !photoSource || !credit || !caption)
          throw Error("Incomplete floor photo rights: " + id);
        const source = roomSource(
          station.sources.find((ref) => ref.url === photoSource) ?? {
            title: credit + " · " + station.title,
            url: photoSource,
          },
        );
        roomSource({ title: license, url: terms });
        const dateLabel =
          station.date ?? existing?.dateLabel ?? existing?.date ?? null;
        const published = /^Published (.+)$/i.exec(dateLabel ?? "")?.[1];
        const captureDate =
          published || /uncertain|unknown|undated/i.test(dateLabel ?? "")
            ? null
            : dateLabel;
        const publicationDate = published
          ? new Date(published + " 00:00:00 GMT").toISOString().slice(0, 10)
          : (source.publication_date ?? null);
        mediaId = existing?.id ?? id;
        const use = {
          id,
          floorId,
          pairedCaseId: room.pairedRoom,
          caseId: room.id,
          stationId: station.id,
          title: station.title,
          mediaId,
          file: station.image,
          sha256,
          caption,
          credit,
          license,
          source: photoSource,
          sourceId: source.id,
          terms,
          date: captureDate,
          dateLabel,
          publicationDate,
        };
        if (!existing) {
          await addPhoto(
            {
              ...station,
              id: room.id,
              credit,
              license,
              photoSource,
              caption,
              terms,
            },
            mediaId,
            {
              sha256,
              date: captureDate,
              dateLabel,
              publicationDate,
              sourceId: source.id,
            },
            roomSource,
          );
          const photo = tourPhotos.at(-1);
          photosByPath.set(photo.file, photo);
          photosByHash.set(sha256, photo);
        }
        firstImage ??= mediaId;
        floorPhotoUses.push(use);
        tourClaims.push({
          id: id + ":caption",
          case_id: room.id,
          floor_id: floorId,
          station_id: station.id,
          station_title: station.title,
          paired_case_id: room.pairedRoom,
          media_id: mediaId,
          text: caption,
          event_date: captureDate,
          citations: [source],
          citationScope: "Photograph and caption",
        });
      }
      tourClaims.push({
        id: id + ":reading",
        case_id: room.id,
        floor_id: floorId,
        station_id: station.id,
        station_title: station.title,
        paired_case_id: room.pairedRoom,
        ...(mediaId ? { media_id: mediaId } : {}),
        text: station.body,
        event_date: station.passageDate ?? null,
        citations: [...citations.values()],
        citationScope: "Floor station",
      });
    }
    if (!caseIds.has(room.id)) {
      const context = floorContexts[room.id] ?? room;
      const { primaryUrl } = context;
      const primary = primaryUrl
        ? [...bibliography.values()].find((ref) => ref.url === primaryUrl)
        : bibliography.values().next().value;
      if (!primary) throw Error("Missing case source for " + room.id);
      tourCases.push({
        id: room.id,
        title: room.title,
        date: room.date,
        era: Number(room.year) >= 1994 ? "Democratic" : "Apartheid",
        category: context.category ?? "Documentary exhibition",
        institution: context.institution ?? "See case sources",
        administration: context.administration ?? "See case sources",
        body: room.stations.map((station) => station.body).join("\n\n"),
        url: primary.url,
        source: primary.title,
        sourceId: primary.id,
        photo: firstImage,
      });
      caseIds.add(room.id);
    }
  }
}

const comparisons = JSON.parse(
  await readFile(new URL("first-floor-comparisons.json", lib), "utf8"),
);
for (const [caseId, account] of Object.entries(comparisons)) {
  if (
    !caseIds.has(caseId) ||
    (account.relatedRoom && !caseIds.has(account.relatedRoom))
  )
    throw Error("Unknown comparison room for " + caseId);
  const citations = account.sources.map(roomSource);
  for (const [part, text] of [
    [
      "apartheid",
      account.earlier.label +
        " · " +
        account.earlier.title +
        ". " +
        account.earlier.body,
    ],
    [
      "democracy",
      account.later.label +
        " · " +
        account.later.title +
        ". " +
        account.later.body,
    ],
    ["finding", account.finding],
  ]) {
    tourClaims.push({
      id: "first-floor:" + caseId + ":" + part,
      case_id: caseId,
      station_id: "comparison",
      text,
      event_date: null,
      citations,
      citationScope: "Paired historical reading",
    });
  }
}

const guideTracks = JSON.parse(
  await readFile(new URL("museum-audio.json", lib), "utf8"),
);
const passageTrack = JSON.parse(
  await readFile(new URL("passage-sound.json", lib), "utf8"),
);
const voiceTerms = "https://creativecommons.org/licenses/by/4.0/";
const voiceModel =
  "https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_GB/cori/medium";
const audioMaster = async (track, details) => {
  const file = "/audio/" + track + ".mp3";
  const data = await readFile(new URL(file.slice(1), assets));
  return {
    id: "audio:" + track,
    type: "Audio recording",
    file,
    sha256: createHash("sha256").update(data).digest("hex"),
    ...details,
  };
};
export const museumAudio = [
  await audioMaster("senzeni-na", {
    ...passageTrack,
    caseId: null,
    source: passageTrack.sources[0].url,
    production:
      "Original instrumental master of the traditional melody. Synthesized keyboard, without third-party sound samples or a borrowed recording.",
  }),
];
passageTrack.sources.forEach(roomSource);
for (const [caseId, track] of Object.entries(guideTracks)) {
  if (!caseIds.has(caseId)) throw Error("Unknown audio room " + caseId);
  const citations = track.sources.map(roomSource);
  museumAudio.push(
    await audioMaster(track.id, {
      caseId,
      title: track.title,
      transcript: track.transcript,
      credit: "Blood & Betrayal · synthetic museum narration",
      license: "CC BY 4.0",
      terms: voiceTerms,
      source: voiceModel,
      sources: track.sources,
      production:
        "Original museum script. Piper en_GB-cori-medium, NVIDIA Hi-Fi TTS data (CC BY 4.0), LibriVox recordings.",
    }),
  );
  tourClaims.push({
    id: "audio:" + caseId + ":reading",
    case_id: caseId,
    text: track.transcript,
    event_date: null,
    citations,
    citationScope: "Spoken museum narration",
  });
  if (track.documentary) {
    const field = track.documentary;
    roomSource({
      title: field.credit + " · " + field.title,
      url: field.source,
    });
    museumAudio.push(
      await audioMaster(field.id, {
        ...field,
        id: "audio:" + field.id,
        caseId,
      }),
    );
  }
}
