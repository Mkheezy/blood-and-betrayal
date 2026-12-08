import type { CSSProperties } from "react";
import type { RoomStation, TopicRoom } from "@/lib/topic-rooms";
import captured from "@/lib/room-viewpoints.json";
import { PhotoPlanes, type ProjectedWork } from "./PhotoPlanes";

type View = { size: [number, number]; hotspots: ProjectedWork[] };
const views = captured as unknown as Record<string, View>;
export function RoomViewpoint({
  room,
  station,
  inspect,
  select,
  interactive,
}: {
  room: TopicRoom;
  station: RoomStation | undefined;
  inspect: () => void;
  select: (i: number) => void;
  interactive: boolean;
}) {
  const src = "/rooms/views/" + room.id;
  if (!station) {
    const large = views[room.id],
      small = views[room.id + "-small"];
    const style = {
      "--large-aspect": large ? large.size[0] / large.size[1] : 1.9,
      "--small-aspect": small ? small.size[0] / small.size[1] : 0.65,
    } as CSSProperties;
    return (
      <div className="static-camera room-overview" style={style}>
        <picture className="room-overview-still">
          <source media="(max-width:650px)" srcSet={src + "-small.webp"} />
          <img
            src={src + ".webp"}
            alt={"Inside the " + room.title + " exhibition room"}
          />
        </picture>
        {interactive &&
          [
            ["large", large],
            ["small", small],
          ].map(
            ([name, v]) =>
              v && (
                <div
                  key={String(name)}
                  className={"static-geometry static-" + name}
                >
                  <PhotoPlanes
                    hotspots={(v as View).hotspots}
                    items={room.stations}
                    onSelect={select}
                    verb="Read"
                  />
                </div>
              ),
          )}
      </div>
    );
  }
  if (!interactive) return null;
  return (
    <div className="room-still-wall">
      <div className="room-still-mount">
        {station.image ? (
          <button
            type="button"
            className="room-static-print"
            onClick={inspect}
            aria-label={"Examine " + station.title}
          >
            <img src={station.image} alt={station.caption || station.title} />
          </button>
        ) : (
          <button
            type="button"
            className="room-static-text"
            onClick={inspect}
            aria-label={"Read " + station.title}
          >
            <small>{station.kind}</small>
            <strong>{station.title}</strong>
            <span>{station.body.split("\n\n")[0]}</span>
          </button>
        )}
        <div className="room-still-caption">
          <span>{station.title}</span>
          <small>{station.credit || room.subtitle}</small>
        </div>
      </div>
    </div>
  );
}
