import marikanaPlate from "./tour-marikana-plate.json";
import aftermath from "./tour-aftermath.json";
import students from "./tour-students.json";
import hospital from "./tour-thembisa.json";
import witness from "./tour-witness.json";
import { exhibits, caseReadings, sourceNote } from "./interpretation";
import { photos, caseById, constitution } from "./model";

export type TourWork = {
  id: string;
  title: string;
  location: string;
  date: string;
  year: string;
  image: string;
  caption: string;
  credit: string;
  license: string;
  photoSource: string;
  paragraphs: string[];
  sources: { title: string; url: string }[];
  relatedPrint?: {
    image: string;
    caption: string;
    credit: string;
    license: string;
    photoSource: string;
  };
  comparison?: {
    title: string;
    image: string;
    caption: string;
    credit: string;
    license: string;
    text: string;
    url: string;
  };
};

function holding(
  id: string,
  title: string,
  location: string,
  date: string,
  year: string,
): TourWork {
  const photo = exhibits.find((p) => p.caseId === id)!;
  const reading = caseReadings[id];
  const sources = [...new Set(reading.sections.flatMap((s) => s.refs))].map(
    (ref) => {
      const s = sourceNote(ref, id);
      return {
        title: s.publisher + " · " + s.title + ". " + s.locator,
        url: s.url,
      };
    },
  );
  return {
    id,
    title,
    location,
    date,
    year,
    sources,
    image: "/collection/" + photo.id + ".jpg",
    caption: photo.caption + " " + photo.date + ".",
    credit: photo.credit,
    license: photo.license,
    photoSource: photo.source,
    paragraphs: reading.sections.map((s) => s.text),
  };
}

const marikana = holding(
  "marikana",
  "Marikana",
  "North West",
  "16 August 2012",
  "2012",
);
const memorialPrint = {
  image: marikana.image,
  caption: marikana.caption,
  credit: marikana.credit,
  license: marikana.license,
  photoSource: marikana.photoSource,
};
const sceneSources = [...marikana.sources, ...marikanaPlate.sources];
Object.assign(marikana, marikanaPlate, {
  sources: sceneSources,
  relatedPrint: memorialPrint,
});
marikana.paragraphs = [
  "On 16 August 2012, South African police shot and killed 34 striking mineworkers at Marikana. One of them was Mgcineni Noki. He was 30. People who watched television coverage of the strike came to recognise his green blanket. His family and friends called him Mambush.",
  "Mambush grew up in the Eastern Cape with his cousin Mbulelo. His father died before he was born. His uncle helped support the family. Years later the cousins worked as rock-drill operators on the platinum belt. Mzoxolo Magidiwana, a locomotive driver who survived the shooting, remembered knowing Mambush from playing football back home.",
  "The rock-drill operators were demanding a monthly wage of R12,500. Noki spoke at their gatherings and took part in negotiations. The wage he brought home supported eight people. His cousin S’novuyo named them in the family’s submission to the commission of inquiry. They were his wife, his five children, his sister and his niece.",
  "The family placed his death at the first of the two shooting scenes. Journalist Nick Davies reported that fourteen bullets struck Noki in his face, neck and legs. Magidiwana remembered seeing him face down with his blanket caught around one shoulder. The family’s submission recorded what his death meant to his sister and to the children who relied on him.",
  "One week later, families gathered near Rustenburg for an interdenominational memorial. The government photographer recorded a woman comforting a miner’s widow. The original caption gives neither woman’s name. The family account that identifies Noki and the photograph that records the public mourning are two separate pieces of evidence.",
];
marikana.comparison = {
  title: "Sharpeville, 1960",
  image: "/media/graves.webp",
  caption: photos.graves.caption,
  credit: photos.graves.credit,
  license: photos.graves.license,
  text: "On 21 March 1960, apartheid police killed 69 people at an anti-pass protest at Sharpeville. In 2012 the right to assemble peacefully was protected by section 17 of the Constitution. At Marikana, families again had to account for the deaths of people shot by police at a gathering. The pass laws, the wage dispute and the institutions that examined these killings each belong to their own history.",
  url: photos.graves.source,
};

marikana.sources.push(
  {
    title:
      "South African History Online · The Sharpeville massacre, 21 March 1960",
    url: caseById("sharpeville")!.url,
  },
  {
    title:
      "Constitution of the Republic of South Africa · Section 17, assembly, demonstration, picket and petition",
    url: constitution,
  },
);

const sowetoPortrait = exhibits.find((p) => p.id === "antoinette-sithole")!;
const studentWork: TourWork = {
  ...students,
  sources: [
    ...students.sources,
    {
      title: "South African History Online · The June 16 Soweto Youth Uprising",
      url: caseById("soweto")!.url,
    },
  ],
  comparison: {
    title: "Soweto, 1976",
    image: "/collection/" + sowetoPortrait.id + ".jpg",
    caption: sowetoPortrait.caption,
    credit: sowetoPortrait.credit,
    license: sowetoPortrait.license,
    url: sowetoPortrait.source,
    text: "On 16 June 1976, pupils marched against the imposition of Afrikaans as a language of instruction. Police opened fire. Hector Pieterson was among the children killed. Forty years later, university students took to the streets over the cost of education. In Soshanguve, a vehicle struck Benjamin Phehla. His university confirmed his student leadership role and said his participation in the gathering that day was unclear.",
  },
};

export const tourWorks: TourWork[] = [
  marikana,
  holding(
    "andries-tatane",
    "Andries Tatane",
    "Ficksburg, Free State",
    "13 April 2011",
    "2011",
  ),
  studentWork,
  holding("esidimeni", "Life Esidimeni", "Gauteng", "2016–2017", "2016"),
  { ...witness, year: String(witness.year) },
  hospital,
  holding(
    "deokaran",
    "Babita Deokaran",
    "Johannesburg, Gauteng",
    "23 August 2021",
    "2021",
  ),
  { ...aftermath, year: String(aftermath.year) },
];
