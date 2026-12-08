import custody from "./floors/custody.json";
import assembly from "./floors/assembly.json";
import { tourWorks, type TourWork } from "./tour";
import { topicRooms, type TopicRoom } from "./topic-rooms";

export type FloorNumber = 1 | 2 | 3;
export type MuseumFloorData = {
  number: FloorNumber;
  title: string;
  question: string;
  works: TourWork[];
  rooms: TopicRoom[];
};

type PairedCase = TopicRoom & {
  location: string;
  date: string;
  year: string;
  pairedRoom: string;
};

function caseFloor(
  number: FloorNumber,
  title: string,
  question: string,
  cases: PairedCase[],
): MuseumFloorData {
  const works = cases.map((item): TourWork => {
    const print = item.stations[0];
    if (
      !print?.image ||
      !print.caption ||
      !print.credit ||
      !print.license ||
      !print.photoSource
    )
      throw new Error("Missing entrance photograph for " + item.id);
    return {
      id: item.id,
      title: item.title,
      location: item.location,
      date: item.date,
      year: String(item.year),
      image: print.image,
      caption: print.caption,
      credit: print.credit,
      license: print.license,
      photoSource: print.photoSource,
      paragraphs: item.stations.map((s) => s.body),
      sources: Array.from(
        new Map(
          item.stations.flatMap((s) =>
            s.sources.map((ref) => [ref.url, ref] as const),
          ),
        ).values(),
      ),
    };
  });
  return { number, title, question, works, rooms: cases };
}

export const museumFloors: MuseumFloorData[] = [
  {
    number: 1,
    title: "South Africa after 1994",
    question:
      "Eight rooms on civilian lives under ANC-led national governments. In each room, an apartheid-era record shows what happened to people facing a related danger.",
    works: tourWorks,
    rooms: topicRooms,
  },
  caseFloor(
    2,
    "State custody and force",
    "From the PEBCO Three to Collins Khosa, what could a family establish after an encounter with state officers?",
    custody,
  ),
  caseFloor(
    3,
    "Policing public gatherings",
    "Who was on the street when police opened fire, and what could families establish afterwards?",
    assembly,
  ),
];
export const museumRooms = museumFloors.flatMap((floor) => floor.rooms);
