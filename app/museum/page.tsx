import { rooms, roomAnchor, wings } from "@/lib/museum";
import { caseReadings } from "@/lib/interpretation";
export const metadata = { title: "Museum room guide" };
export default function Page() {
  return (
    <article className="museum-directory">
      <header className="directory-head">
        <a className="jump" href="/#opening">
          ← Museum entrance
        </a>
        <h1>The room guide.</h1>
        <p>Choose a room to walk to its exhibit, or open its story here.</p>
      </header>
      {wings.map((wing) => (
        <section className="directory-wing" key={wing}>
          <h2>{wing}</h2>
          <ol>
            {rooms.map(
              (r, i) =>
                r.wing === wing && (
                  <li key={r.id}>
                    <span className="room-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <a className="directory-room" href={"/#" + roomAnchor(r)}>
                        {r.name} <span>↗</span>
                      </a>
                      <small>{r.date}</small>
                    </div>
                    {r.caseId && (
                      <a
                        className="directory-story"
                        href={"/museum/" + r.caseId}
                      >
                        {caseReadings[r.caseId].title} →
                      </a>
                    )}
                  </li>
                ),
            )}
          </ol>
        </section>
      ))}
    </article>
  );
}
