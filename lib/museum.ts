import sources from "./museum-sources.json";

export type Room = {
  id: string;
  name: string;
  title: [string, string];
  date: string;
  intro: string;
  photo?: string;
  companion?: string;
  plate: string;
  links: [string, string][];
  sources?: typeof sources.after;
};
export const rooms: Room[] = [
  {
    id: "opening",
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
    name: "Sharpeville",
    title: ["AFTER THE", "GUNFIRE."],
    date: "Sharpeville · 21 March 1960",
    intro:
      "Police opened fire on people protesting against pass laws. Sixty-nine people were killed. A row of graves at Phelindaba Cemetery marks their deaths.",
    photo: "graves",
    plate: "Phelindaba Cemetery, 2017",
    sources: sources.sharpeville,
    links: [["Read the Sharpeville record", "/cases/sharpeville"]],
  },
  {
    id: "transition",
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
  {
    id: "after",
    name: "Marikana",
    title: ["MARIKANA.", ""],
    date: "North West · 16 August 2012",
    intro:
      "Police shot and killed 34 striking mineworkers at Marikana. Follow the photographic record from the mine landscape to the ground where people died.",
    photo: "lonmin",
    companion: "koppie",
    plate: "Lonmin mine landscape, December 2014",
    sources: sources.after,
    links: [
      ["Inspect Jeannette Unite’s memorial artwork", "/evidence/photo-koppie"],
      ["Read the Marikana case", "/cases/marikana"],
      ["Examine the commission record", "/evidence/marikana"],
    ],
  },
  {
    id: "people",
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
