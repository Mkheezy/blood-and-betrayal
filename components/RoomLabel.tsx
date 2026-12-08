import guides from "@/lib/museum-audio.json";
import passageSound from "@/lib/passage-sound.json";
import type { MuseumFloorData } from "@/lib/museum-floors";
import type { EraComparison, RoomStation, TopicRoom } from "@/lib/topic-rooms";
import { CorrectionForm } from "./CorrectionForm";

function ComparedRecords({ account }: { account: EraComparison }) {
  return (
    <div className="era-account">
      <div className="era-columns">
        {[account.earlier, account.later].map((period, i) => (
          <section key={period.title}>
            <p className="tour-label">
              {i === 0 ? "Apartheid government" : "Democratic South Africa"}
            </p>
            <small>{period.label}</small>
            <h3>{period.title}</h3>
            <p>{period.body}</p>
          </section>
        ))}
      </div>
      <h3>What the records show</h3>
      <p>{account.finding}</p>
    </div>
  );
}

export function RoomLabel({
  room,
  station,
  inbox,
  partner,
  visitPartner,
  titleId = "room-panel-title",
}: {
  room: TopicRoom;
  station: RoomStation;
  inbox: boolean;
  partner?: TopicRoom;
  visitPartner?: () => void;
  titleId?: string;
}) {
  return (
    <article className="reading-interior room-label-reading">
      <p className="tour-label">
        {room.title} <span> / </span> {station.kind}
      </p>
      <h2 id={titleId}>{station.title}</h2>
      {station.date && <p className="reading-place">{station.date}</p>}
      {station.comparison && <ComparedRecords account={station.comparison} />}
      {partner && !station.comparison && /compar/i.test(station.kind) && (
        <div className="upper-pair">
          {[room, partner]
            .sort(
              (a, b) =>
                Number(a.periodLabel.slice(0, 4)) -
                Number(b.periodLabel.slice(0, 4)),
            )
            .map((r) => (
              <div key={r.id}>
                <small>{r.periodLabel}</small>
                <strong>{r.title}</strong>
              </div>
            ))}
        </div>
      )}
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
      {!station.comparison && (
        <div className="tour-prose">
          {station.body.split("\n\n").map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      {partner &&
        (station.id === "comparison" ||
          /compar|paired/i.test(station.kind)) && (
          <button
            className="change-level"
            onClick={visitPartner}
            aria-label={"Visit " + partner.title + " room"}
          >
            Visit {partner.title} room
          </button>
        )}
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

function AudioTranscript({ roomId }: { roomId: string }) {
  const guide = guides[roomId as keyof typeof guides];
  return (
    <details>
      <summary>Room audio and transcript</summary>
      <p>Original museum narration · synthetic voice</p>
      <p>{guide.transcript}</p>
      {"documentary" in guide && (
        <>
          <strong>{guide.documentary.title}</strong>
          <p>{guide.documentary.transcript}</p>
          <small>{guide.documentary.credit}</small>
        </>
      )}
    </details>
  );
}

export function RoomTranscript({ floors }: { floors: MuseumFloorData[] }) {
  const rooms = floors.flatMap((f) => f.rooms);
  return (
    <noscript>
      <style>
        {
          ".virtual-tour,.tour-dialog,.museum-sound-controls{display:none!important}html,body{overflow:auto!important}"
        }
      </style>
      <section className="tour-without-js">
        <h1>Blood &amp; Betrayal</h1>
        <p>Choose a room to explore its photographs, stories and wall texts.</p>
        <details>
          <summary>Passage music · {passageSound.title}</summary>
          <p>{passageSound.transcript}</p>
          <small>{passageSound.credit}</small>
        </details>
        <nav aria-label="Museum rooms">
          {floors.map((f) => (
            <div key={f.number} id={"floor/" + f.number}>
              <h2>
                Floor {f.number} · {f.title}
              </h2>
              <p>{f.question}</p>
              {f.rooms.map((r) => (
                <a key={r.id} href={"#room/" + r.id}>
                  {r.title}
                </a>
              ))}
            </div>
          ))}
        </nav>
        {floors.map((floor) =>
          floor.rooms.map((room, i) => (
            <article key={room.id} id={room.id}>
              <p className="tour-label">
                Floor {floor.number} · Room {String(i + 1).padStart(2, "0")}
              </p>
              <h2 id={"room/" + room.id}>{room.title}</h2>
              <p>{room.subtitle}</p>
              <AudioTranscript roomId={room.id} />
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
                  {s.comparison ? (
                    <ComparedRecords account={s.comparison} />
                  ) : (
                    s.body.split("\n\n").map((p, j) => <p key={j}>{p}</p>)
                  )}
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
              {room.pairedRoom && (
                <p>
                  <a href={"#room/" + room.pairedRoom}>
                    Visit {rooms.find((r) => r.id === room.pairedRoom)?.title}{" "}
                    room
                  </a>
                </p>
              )}
              <a href={"#floor/" + floor.number}>
                Return to the floor {floor.number} hall
              </a>
            </article>
          )),
        )}
      </section>
    </noscript>
  );
}
