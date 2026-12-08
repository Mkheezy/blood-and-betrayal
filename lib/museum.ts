import { caseById } from "./model";

export const wings = [
  "Entrance",
  "Apartheid",
  "The transition",
  "Democratic South Africa",
  "Remembrance",
] as const;
export type Wing = (typeof wings)[number];
export type Room = {
  id: string;
  wing: Wing;
  name: string;
  title: [string, string];
  date: string;
  intro: string;
  photo?: string;
  companion?: string;
  plate: string;
  links: [string, string][];
  caseId?: string;
  installation?: [string, string, string];
};
function caseRoom(
  id: string,
  wing: Wing,
  name: string,
  title: [string, string],
  inscription?: [string, string, string],
): Room {
  const record = caseById(id)!;
  return {
    id,
    caseId: id,
    wing,
    name,
    title,
    date: record.date,
    intro: record.body,
    photo: record.photo,
    plate: inscription?.[0] ?? name,
    installation: inscription,
    links: [["Open the case record", "/cases/" + id]],
  };
}
export const rooms: Room[] = [
  {
    id: "opening",
    wing: "Entrance",
    name: "Entrance hall",
    title: ["BLOOD", "& BETRAYAL."],
    date: "South Africa",
    intro: "Money can be recovered. Lives cannot.",
    photo: "funeral",
    plate: "Queenstown funeral, 1985",
    links: [["Photograph and attribution", "/evidence/photo-funeral"]],
  },
  {
    id: "before",
    wing: "Apartheid",
    caseId: "passes",
    name: "The pass laws",
    title: ["A LIFE", "ON PAPER."],
    date: "South Africa · 1956",
    intro:
      "A passbook could decide where a person lived or worked. In 1956, women organised against the extension of pass laws to women.",
    photo: "women",
    companion: "pass",
    plate: "Women demonstrate against pass laws, 1956",
    links: [
      ["Read the pass laws record", "/cases/passes"],
      ["Explore apartheid history", "/history"],
    ],
  },
  {
    id: "sharpeville",
    wing: "Apartheid",
    name: "Sharpeville",
    title: ["AFTER THE", "GUNFIRE."],
    date: "Sharpeville · 21 March 1960",
    intro:
      "Police opened fire on people protesting against pass laws. Sixty-nine people were killed. A row of graves at Phelindaba Cemetery marks their deaths.",
    photo: "graves",
    plate: "Phelindaba Cemetery, 2017",
    caseId: "sharpeville",
    links: [["Read the Sharpeville record", "/cases/sharpeville"]],
  },
  caseRoom(
    "soweto",
    "Apartheid",
    "Soweto",
    ["SOWETO.", "16 JUNE."],
    ["SOWETO", "16 June 1976", "Students and the language of instruction"],
  ),
  caseRoom(
    "biko",
    "Apartheid",
    "Steve Biko",
    ["STEVE", "BIKO."],
    [
      "STEVE BIKO",
      "Black Consciousness",
      "Died in detention · 12 September 1977",
    ],
  ),
  caseRoom("mogopa", "Apartheid", "Mogopa", ["REMOVED", "FROM HOME."]),
  caseRoom(
    "cradock",
    "Apartheid",
    "The Cradock Four",
    ["THE CRADOCK", "FOUR."],
    [
      "THE CRADOCK FOUR",
      "Matthew Goniwe · Fort Calata",
      "Sparrow Mkhonto · Sicelo Mhlauli",
    ],
  ),
  caseRoom(
    "emergency",
    "Apartheid",
    "States of emergency",
    ["UNDER", "EMERGENCY."],
    [
      "STATES OF EMERGENCY",
      "1985   ·   Selected districts",
      "1986   ·   Nationwide emergency",
    ],
  ),
  caseRoom("detention", "Apartheid", "Detention", ["HELD WITHOUT", "TRIAL."]),
  {
    id: "transition",
    wing: "The transition",
    caseId: "election",
    name: "The first vote",
    title: ["THE FIRST", "VOTE."],
    date: "Inanda · April 1994",
    intro:
      "At Ohlange School, Nelson Mandela cast his ballot. Across the country, South Africans voted in their first national election with universal adult suffrage.",
    photo: "vote",
    companion: "ballot",
    plate: "Nelson Mandela voting, April 1994",
    links: [
      ["Read the election record", "/cases/election"],
      ["Explore constitutional rights", "/your-rights"],
    ],
  },
  caseRoom(
    "trc",
    "The transition",
    "Truth and Reconciliation",
    ["GIVING", "TESTIMONY."],
    [
      "TRUTH AND RECONCILIATION",
      "1995   ·   The founding Act",
      "1998   ·   The first five report volumes",
    ],
  ),
  caseRoom(
    "constitution",
    "The transition",
    "The Constitution",
    ["A BILL", "OF RIGHTS."],
    ["THE CONSTITUTION", "1996   ·   Adopted", "1997   ·   Came into effect"],
  ),
  caseRoom(
    "andries-tatane",
    "Democratic South Africa",
    "Andries Tatane",
    ["ANDRIES", "TATANE."],
    [
      "ANDRIES TATANE",
      "Ficksburg   ·   13 April 2011",
      "A community newspaper and a public protest",
    ],
  ),
  {
    id: "after",
    wing: "Democratic South Africa",
    name: "Marikana",
    title: ["MARIKANA.", ""],
    date: "North West · 16 August 2012",
    intro:
      "Mgcineni Noki played football, worked a rock drill and supported eight people. He was 30 when police killed him at Marikana. His family brought his story to the commission.",
    photo: "lonmin",
    companion: "koppie",
    plate: "Lonmin mine landscape, December 2014",
    caseId: "marikana",
    links: [
      ["Inspect Jeannette Unite’s memorial artwork", "/evidence/photo-koppie"],
      ["Read the Marikana case", "/cases/marikana"],
      ["Examine the commission record", "/evidence/marikana"],
    ],
  },
  {
    id: "life-esidimeni",
    wing: "Democratic South Africa",
    caseId: "esidimeni",
    name: "Life Esidimeni",
    title: ["LIFE", "ESIDIMENI."],
    date: "Gauteng · 2015 onwards",
    intro:
      "Ntombifuthi Dhladhla last saw her brother Joseph Gumede in December 2015. He died in July 2016. His family only learned of his death the following February.",
    plate: "Transfers, testimony and the inquest",
    installation: [
      "LIFE ESIDIMENI",
      "2016   ·   Transfers from care",
      "2024   ·   The inquest findings",
    ],
    links: [["Read the Life Esidimeni record", "/cases/esidimeni"]],
  },
  {
    id: "babita-deokaran",
    wing: "Democratic South Africa",
    caseId: "deokaran",
    name: "Babita Deokaran",
    title: ["BABITA", "DEOKARAN."],
    date: "Gauteng · 23 August 2021",
    intro:
      "At a memorial for Babita Deokaran, her sister remembered a mother with a quirky sense of humour. A candlelight vigil marked the spot where she had been killed.",
    plate: "Babita Deokaran, remembered",
    installation: [
      "BABITA DEOKARAN",
      "23 August 2021   ·   Johannesburg",
      "23 August 2022   ·   The vigil",
    ],
    links: [["Read the case record", "/cases/deokaran"]],
  },
  caseRoom(
    "gnu",
    "Democratic South Africa",
    "Government of National Unity",
    ["A NEW", "GOVERNMENT."],
    [
      "GOVERNMENT OF NATIONAL UNITY",
      "May 2024   ·   National election",
      "June 2024   ·   Formation of the GNU",
    ],
  ),
  {
    id: "people",
    wing: "Remembrance",
    name: "The wall of names",
    title: ["SAY THEIR", "NAMES."],
    date: "The memorial",
    intro:
      "Steve Biko. Fort Calata. Babita Deokaran. Each name on this wall opens a life and the evidence that survives it.",
    plate: "The wall of names",
    links: [["Meet the people", "/memorial"]],
  },
  {
    id: "public-record",
    wing: "Remembrance",
    name: "The reading room",
    title: ["ON THE", "RECORD."],
    date: "The public record",
    intro:
      "What happened after the funerals? Follow the commission findings, inquest decisions and court records for each case.",
    photo: "marikana",
    plate: "Marikana memorial banner, Cape Town, 2015",
    links: [
      ["Open the accountability tracker", "/accountability"],
      ["Life Esidimeni", "/cases/esidimeni"],
      ["Babita Deokaran", "/cases/deokaran"],
    ],
  },
];

export function roomForCase(id: string) {
  return rooms.find((room) => room.caseId === id);
}
export function roomAnchor(room: Room) {
  return room.id === "after" ? "marikana" : room.id;
}
