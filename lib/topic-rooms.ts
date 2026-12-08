import { tourWorks, type TourWork } from "./tour";
import marikana from "./room-plates/marikana.json";
import tatane from "./room-plates/andries-tatane.json";
import fees from "./room-plates/fees-must-fall.json";
import esidimeni from "./room-plates/esidimeni.json";
import kwaThema from "./room-plates/kwathema-2019.json";
import hospital from "./room-plates/thembisa-hospital.json";
import deokaran from "./room-plates/deokaran.json";
import usindiso from "./room-plates/usindiso.json";

import comparisons from "./first-floor-comparisons.json";

type Period = { label: string; title: string; body: string };
export type EraComparison = {
  title: string;
  earlier: Period;
  later: Period;
  finding: string;
  sources: Source[];
  relatedRoom?: string;
};
const firstFloorComparisons: Record<string, EraComparison> = comparisons;
type Source = { title: string; url: string };
export type RoomStation = {
  id: string;
  title: string;
  kind: string;
  body: string;
  comparison?: EraComparison;
  sources: Source[];
  image?: string;
  caption?: string;
  credit?: string;
  license?: string;
  photoSource?: string;
  terms?: string;
  date?: string;
};
export type TopicRoom = {
  periodLabel: string;
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  pairedRoom?: string;
  stations: RoomStation[];
};
type Selection = [title: string, ...paragraphs: number[]];
type Hang = {
  accent: string;
  subtitle: string;
  first: Selection;
  story: Selection;
  record: Selection;
  plates: Omit<RoomStation, "kind">[];
};
const hang: Record<string, Hang> = {
  marikana: {
    accent: "#6f332d",
    subtitle: "The platinum belt · North West",
    first: ["The commission frame", 0],
    story: ["The life of Mambush", 1, 2],
    record: ["The first shooting scene", 3],
    plates: marikana,
  },
  "andries-tatane": {
    accent: "#535d48",
    subtitle: "Meqheleng · Ficksburg",
    first: ["After the verdict", 2],
    story: ["The newspaper he paid to print", 0],
    record: ["13 April in Ficksburg", 1],
    plates: tatane,
  },
  "fees-must-fall": {
    accent: "#4c505f",
    subtitle: "Soshanguve and Cape Town · 2016",
    first: ["Outside the Bremner Building", 1],
    story: ["A student at the registration queue", 0],
    record: ["A bursary in Benjamin’s name", 2, 3],
    plates: fees,
  },
  esidimeni: {
    accent: "#465952",
    subtitle: "Families and the Gauteng health system",
    first: ["The families outside the department", 1],
    story: ["Joseph Gumede", 0],
    record: ["What the families heard in court", 2],
    plates: esidimeni,
  },
  "kwathema-2019": {
    accent: "#744a33",
    subtitle: "White City · Springs",
    first: ["White City, 4 September", 0],
    story: ["Wajebe Ayelo’s account", 2],
    record: ["The people who had to leave", 1, 3],
    plates: kwaThema,
  },
  "thembisa-hospital": {
    accent: "#3e585f",
    subtitle: "Shonisani Lethole · June 2020",
    first: ["The hospital entrance", 0],
    story: ["Food that never reached him", 1],
    record: ["The Health Ombud’s findings", 2, 3, 4],
    plates: hospital,
  },
  deokaran: {
    accent: "#5c4151",
    subtitle: "Babita Deokaran · Johannesburg",
    first: ["Outside her home", 1],
    story: ["Her sister’s memories", 0],
    record: ["The six guilty pleas", 2],
    plates: deokaran,
  },
  usindiso: {
    accent: "#594b40",
    subtitle: "80 Albert Street · Marshalltown",
    first: ["The courtyard after the fire", 0],
    story: ["Joyce and Memory", 2],
    record: ["The building and its neighbours", 1, 3],
    plates: usindiso,
  },
};
function passage(
  work: TourWork,
  selection: Selection,
  id: string,
  kind: string,
): RoomStation {
  const [title, ...indices] = selection;
  return {
    id,
    title,
    kind,
    body: indices.map((i) => work.paragraphs[i]).join("\n\n"),
    sources: work.sources,
  };
}
export const topicRooms: TopicRoom[] = tourWorks.map((work) => {
  const h = hang[work.id];
  const first = {
    ...passage(work, h.first, "opening-print", "Photograph"),
    image: work.image,
    caption: work.caption,
    credit: work.credit,
    license: work.license,
    photoSource: work.photoSource,
  };
  const plates = h.plates.map((p) => ({ ...p, kind: "Photograph" }));
  const stations: RoomStation[] = [
    first,
    passage(work, h.story, "life", "Personal history"),
    ...plates.slice(0, 1),
  ];
  if (work.relatedPrint)
    stations.push({
      ...work.relatedPrint,
      id: "memorial",
      title: "A week after the shooting",
      kind: "Photograph",
      body: work.paragraphs[4],
      sources: work.sources,
    });
  stations.push(
    passage(work, h.record, "record", "Public record"),
    ...plates.slice(1),
  );
  const comparison = firstFloorComparisons[work.id];
  const print = work.comparison;
  stations.push({
    id: "comparison",
    title: comparison.title,
    kind: "Historical comparison",
    body: [
      comparison.earlier.title + ". " + comparison.earlier.body,
      comparison.later.title + ". " + comparison.later.body,
      comparison.finding,
    ].join("\n\n"),
    comparison,
    sources: comparison.sources,
    ...(print && {
      image: print.image,
      caption: print.caption,
      credit: print.credit,
      license: print.license,
      photoSource: print.url,
    }),
  });
  return {
    id: work.id,
    title: work.title,
    subtitle: h.subtitle,
    pairedRoom: comparison.relatedRoom,
    periodLabel: comparison.later.label,
    accent: h.accent,
    stations,
  };
});
