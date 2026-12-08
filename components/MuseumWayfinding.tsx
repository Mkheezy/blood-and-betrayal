import type { MuseumFloorData, FloorNumber } from "@/lib/museum-floors";
import type { TourWork } from "@/lib/tour";
import { Glyph } from "./TourGlyph";

export function LiftDirectory({
  floors,
  current,
  inRoom,
  titleId,
  travel,
}: {
  floors: MuseumFloorData[];
  current: FloorNumber;
  inRoom: boolean;
  titleId: string;
  travel: (level: FloorNumber) => void;
}) {
  return (
    <div className="lift-directory">
      <p className="lift-location">
        LIFT · LEVEL {String(current).padStart(2, "0")} / 03
      </p>
      <h2 id={titleId}>Choose a floor</h2>
      <ol>
        {floors.map((f) => (
          <li key={f.number}>
            <button
              aria-current={current === f.number ? "location" : undefined}
              onClick={() => travel(f.number)}
            >
              <span className="lift-key" aria-hidden="true">
                {String(f.number).padStart(2, "0")}
              </span>
              <span className="lift-destination">
                <small>
                  Floor {f.number}
                  {current === f.number &&
                    (inRoom ? " · Return to hall" : " · Hall entrance")}
                </small>
                <strong>{f.title}</strong>
                <span>
                  {f.number === 1
                    ? "Marikana, Life Esidimeni and six more case rooms"
                    : f.rooms.map((r) => r.title).join("  /  ")}
                </span>
              </span>
              <Glyph kind="right" size={18} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HallPlaque({
  work,
  openRoom,
}: {
  work: TourWork;
  openRoom: () => void;
}) {
  return (
    <article className="reading-interior magnified-plaque">
      <p className="tour-label">
        {work.location} · Case date {work.date}
      </p>
      <h2 id="hall-panel-title">{work.title}</h2>
      <figure className="reader-print">
        <img src={work.image} alt={work.caption} />
        <figcaption>
          {work.caption}
          <small>
            {work.credit} · {work.license}
          </small>
        </figcaption>
      </figure>
      <button className="change-level" onClick={openRoom}>
        Enter the exhibition room <Glyph kind="right" />
      </button>
    </article>
  );
}
