import {
  photos as originalPhotos,
  records as originalCases,
  people as originalPeople,
  milestones,
  earlierMilestones,
  rights as baseRights,
  constitution,
  memorialSources as additionalMemorialSources,
} from "./catalog.js";
export const sluggify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export type CaseRecord = {
  id: string;
  title: string;
  date: string;
  era: string;
  institution: string;
  administration: string;
  category: string;
  body: string;
  url: string;
  source: string;
  photo?: string;
};
export type Person = {
  name: string;
  birth: string;
  date: string;
  job: string;
  province: string;
  caseId: string;
  bio: string;
  url: string;
  year: string;
};
export type Photo = {
  id: string;
  caption: string;
  credit: string;
  source: string;
  license: string;
  terms: string;
};
export const records = originalCases as CaseRecord[];
export const people = originalPeople as Person[];
export const photos = originalPhotos as Record<string, Photo>;
export { constitution };
export const memorialSources: Record<string,{title:string;url:string}[]> = additionalMemorialSources;
export const originals = {
  npa: "https://www.npa.gov.za/media/outcome-life-esidimeni-tragedy-inquest-and-decision-prosecute",
  siu: "https://www.siu.org.za/siu-welcomes-sentencing-of-six-men-linked-to-the-murder-of-babita-deokaran/",
  quote:
    "https://www.greenleft.org.au/1993/119/south-african-unions-democracy-more-elections",
  check:
    "https://africacheck.org/fact-checks/spotchecks/were-these-words-about-apartheid-and-anc-uttered-mandela",
};
export const routes = [
  ["/", "Museum"],
  ["/archive", "The archive"],
  ["/memorial", "Memorial"],
  ["/then-and-now", "Then & now"],
  ["/evidence", "Evidence room"],
  ["/history", "Historical archive"],
  ["/timeline", "Timeline"],
  ["/accountability", "Accountability clocks"],
  ["/network", "Institutional network"],
  ["/map", "Map of South Africa"],
  ["/your-rights", "Your rights"],
  ["/methodology", "Methodology"],
  ["/corrections", "Corrections"],
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/admin", "Editorial desk"],
];
export const rights = [
  ...baseRights,
  [
    "Expression",
    "16",
    "Section 16 protects expression, including media freedom, subject to the limits set out in the Constitution.",
  ],
  [
    "Just administrative action",
    "33",
    "Public administration must act lawfully, reasonably and fairly. Written reasons can be requested when a decision adversely affects rights.",
  ],
  [
    "Access to courts",
    "34",
    "People may have a legal dispute decided in a fair public hearing by a court or an appropriate independent and impartial tribunal.",
  ],
];
export const citations = (r: CaseRecord) =>
  r.body
    .match(/[^.!?]+[.!?](?:\s|$)|[^.!?]+$/g)
    ?.map((s, i) => ({
      id: r.id + "-" + (i + 1),
      text: s.trim(),
      url: r.url,
    })) ?? [];
export const caseById = (id: string) => records.find((r) => r.id === id);
export type Entry = {
  caseId: string;
  date: string;
  kind: string;
  text: string;
  url: string;
  source: string;
  iso?: string;
  hold?: boolean;
};
export const proceedings: Entry[] = [
  ...Object.entries(earlierMilestones).flatMap(([caseId, entries]) =>
    entries.map(([date, kind, text, url, source]) => ({
      caseId,
      date,
      kind,
      text,
      url,
      source,
    })),
  ),
  ...milestones.map(([caseId, date, kind, text, url, source]) => ({
    caseId,
    date,
    kind,
    text,
    url: url || caseById(caseId)!.url,
    source: source || caseById(caseId)!.source,
    iso:
      caseId === "deokaran"
        ? "2023-08-22"
        : caseId === "esidimeni"
          ? "2024-07-10"
          : undefined,
  })),
  {
    caseId: "esidimeni",
    date: "13 April 2026",
    iso: "2026-04-13",
    kind: "Decision to prosecute",
    text: "SAnews reported the National Prosecuting Authority’s confirmation of the decision to institute prosecutions. The date records public confirmation.",
    url: "https://www.sanews.gov.za/south-africa/implicated-individuals-life-esidimeni-tragedy-be-prosecuted",
    source: "SAnews · NPA spokesperson Lumka Mahanjana",
  },
];
export const stages = [
  "Research required",
  "Source identified",
  "Corroboration required",
  "Fact-checked",
  "Legal review required",
  "Approved",
  "Published",
  "Correction required",
  "Archived",
] as const;
export const legalCategories = [
  "Investigation",
  "Arrest",
  "Criminal charge",
  "Prosecution",
  "Inquest",
  "Conviction",
  "Acquittal",
  "Appeal",
  "Civil compensation",
  "Disciplinary action",
  "Resignation",
  "Dismissal",
  "Institutional reform",
];
export type Location = {
  id: string;
  province: string;
  municipality: string;
  year: number;
  coordinates: [number, number];
  status: string;
};
export const locations: Location[] = [
  {
    id: "andries-tatane",
    province: "Free State",
    municipality: "Setsoto",
    year: 2011,
    coordinates: [27.88, -28.87],
    status: "Acquittal",
  },
  {
    id: "sharpeville",
    province: "Gauteng",
    municipality: "Emfuleni",
    year: 1960,
    coordinates: [27.9, -26.7],
    status: "Historical finding",
  },
  {
    id: "soweto",
    province: "Gauteng",
    municipality: "City of Johannesburg",
    year: 1976,
    coordinates: [27.9, -26.25],
    status: "Historical finding",
  },
  {
    id: "biko",
    province: "Gauteng",
    municipality: "City of Tshwane",
    year: 1977,
    coordinates: [28.19, -25.75],
    status: "Inquest record",
  },
  {
    id: "cradock",
    province: "Eastern Cape",
    municipality: "Inxuba Yethemba",
    year: 1985,
    coordinates: [25.62, -32.17],
    status: "Inquest record",
  },
  {
    id: "election",
    province: "KwaZulu-Natal",
    municipality: "eThekwini",
    year: 1994,
    coordinates: [30.94, -29.69],
    status: "Historical milestone",
  },
  {
    id: "marikana",
    province: "North West",
    municipality: "Rustenburg",
    year: 2012,
    coordinates: [27.5, -25.7],
    status: "Commission findings",
  },
  {
    id: "deokaran",
    province: "Gauteng",
    municipality: "City of Johannesburg",
    year: 2021,
    coordinates: [28.05, -26.2],
    status: "Convictions recorded",
  },
  {
    id: "esidimeni",
    province: "Gauteng",
    municipality: "Multiple municipalities",
    year: 2016,
    coordinates: [28.1, -26],
    status: "Inquest finding",
  },
];
export const dayCount = (start: string, now = new Date(), end?: string) =>
  Math.max(
    0,
    Math.floor(
      (Date.parse(
        (end ||
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "Africa/Johannesburg",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(now)) + "T00:00:00Z",
      ) -
        Date.parse(start + "T00:00:00Z")) /
        86400000,
    ),
  );
export const backlog = [
  "Collins Khosa",
  "Nathaniel Julies",
  "Mthokozisi Ntumba",
  "Sindiso Magaqa",
  "Jimmy Mohlala",
  "Moss Phakoe",
  "Fikile Ntshangase",
  "Sikhosiphi Rhadebe",
  "Killings of Abahlali baseMjondolo activists",
  "Michael Komape",
  "Enock Mpianzi",
  "Lily Mine disaster",
  "Political violence in KwaZulu-Natal",
  "Moerane Commission",
  "Municipal accountability failures",
  "Protection of whistleblowers",
];
