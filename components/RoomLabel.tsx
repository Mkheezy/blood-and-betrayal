import type { RoomStation, TopicRoom } from "@/lib/topic-rooms";
import { CorrectionForm } from "./CorrectionForm";

export function RoomLabel({
  room,
  station,
  inbox,
}: {
  room: TopicRoom;
  station: RoomStation;
  inbox: boolean;
}) {
  return (
    <article className="reading-interior room-label-reading">
      <p className="tour-label">
        {room.title} <span> / </span> {station.kind}
      </p>
      <h2 id="room-panel-title">{station.title}</h2>
      {station.date && <p className="reading-place">{station.date}</p>}
      {station.image && (
        <figure className="reader-print">
          <img src={station.image} alt={station.caption || station.title} />
          <figcaption>
            {station.caption}
            <small>
              {[station.credit, station.license].filter(Boolean).join(" · ")}
            </small>
          </figcaption>
        </figure>
      )}
      <div className="tour-prose">
        {station.body.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <details className="tour-references">
        <summary>Sources{station.image ? " and image credit" : ""}</summary>
        <ol>
          {station.sources.map((s, i) => (
            <li key={i}>
              {s.title}
              <small>{s.url}</small>
            </li>
          ))}
          {station.photoSource && (
            <li>
              {station.credit}
              <small>{station.photoSource}</small>
            </li>
          )}
          {station.terms && (
            <li>
              {station.license}
              <small>{station.terms}</small>
            </li>
          )}
        </ol>
      </details>
      <details className="tour-references">
        <summary>Request a correction or image review</summary>
        <CorrectionForm record={room.id + "/" + station.id} connected={inbox} />
      </details>
    </article>
  );
}

export function RoomTranscript({ rooms }: { rooms: TopicRoom[] }) {
  return (
    <noscript>
      <style>
        {
          ".virtual-tour,.tour-dialog{display:none!important}html,body{overflow:auto!important}"
        }
      </style>
      <section className="tour-without-js">
        <h1>Blood &amp; Betrayal</h1>
        <p>Choose a room to explore its photographs, stories and wall texts.</p>
        <nav aria-label="Museum rooms">
          {rooms.map((r) => (
            <a key={r.id} href={"#room/" + r.id}>
              {r.title}
            </a>
          ))}
        </nav>
        {rooms.map((room, i) => (
          <article key={room.id} id={room.id}>
            <p className="tour-label">Room {String(i + 1).padStart(2, "0")}</p>
            <h2 id={"room/" + room.id}>{room.title}</h2>
            <p>{room.subtitle}</p>
            {room.stations.map((s) => (
              <section key={s.id} data-station={s.id}>
                <p className="tour-label">{s.kind}</p>
                <h3>{s.title}</h3>
                {s.image && (
                  <figure>
                    <img
                      loading="lazy"
                      src={s.image}
                      alt={s.caption || s.title}
                    />
                    <figcaption>
                      {s.caption} · {s.credit}
                      {s.license && " · " + s.license}
                    </figcaption>
                  </figure>
                )}
                {s.body.split("\n\n").map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
                <details>
                  <summary>Sources</summary>
                  <ol>
                    {s.sources.map((ref, j) => (
                      <li key={j}>
                        {ref.title} · {ref.url}
                      </li>
                    ))}
                    {s.photoSource && <li>{s.photoSource}</li>}
                    {s.terms && <li>{s.terms}</li>}
                  </ol>
                </details>
              </section>
            ))}
          </article>
        ))}
      </section>
    </noscript>
  );
}
