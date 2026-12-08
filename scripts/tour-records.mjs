import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";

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
  return tourSources.get(url);
}

async function addPhoto(work, photoId, photo) {
  const terms = photo.terms || work.terms || work.photoSource;
  const bytes = await readFile(new URL(work.image.slice(1), assets));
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
    sha256: createHash("sha256").update(bytes).digest("hex"),
    usage: "Full-frame photograph on the museum wall and in the reading panel",
    consent:
      "Editorial documentary photograph. See the publisher’s credit and permissions.",
    humanEditorialApproval: "Pending production review",
    ...photo,
  });
  cite({ title: work.license, url: terms });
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
