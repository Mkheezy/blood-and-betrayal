import { notFound } from "next/navigation";
import { CaseReading } from "@/components/CaseReading";
import { MuseumObject } from "@/components/MuseumObject";
import { records, caseById } from "@/lib/model";
import { rooms, roomAnchor } from "@/lib/museum";

export const generateStaticParams = () => records.map((r) => ({ slug: r.id }));
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const r = caseById((await params).slug);
  return { title: r ? r.title + " · Museum exhibition" : "Museum" };
}
export default async function Exhibit({ params }: Props) {
  const { slug } = await params;
  const r = caseById(slug);
  const index = rooms.findIndex((room) => room.caseId === slug),
    room = rooms[index];
  if (!r || !room) notFound();
  const next = rooms[index + 1];
  return (
    <article className="exhibition-room" data-wing={room.wing}>
      <div className="room-masthead">
        <div className="room-coordinates">
          <a href={"/#" + roomAnchor(room)}>← Return to the gallery</a>
          <span>
            {room.wing} <b>/</b> Room {String(index + 1).padStart(2, "0")}
          </span>
        </div>
        <h1>{r.title}</h1>
      </div>
      <div className="room-layout">
        <div className="room-object">
          <MuseumObject record={r} />
        </div>
        <CaseReading id={slug} contextPlate={false} showPlates={false} />
      </div>
      <nav className="room-door" aria-label="Continue your visit">
        <a href="/museum">All case readings</a>
        {next && (
          <a href={"/#" + roomAnchor(next)}>
            <small>Next room</small>
            <strong>{next.name}　→</strong>
          </a>
        )}
      </nav>
    </article>
  );
}
