import { MuseumWalk } from "@/components/MuseumWalk";
import { rooms } from "@/lib/museum";
import { photos } from "@/lib/model";
import { Icon } from "@/components/Shared";

export default function Home() {
  return (
    <>
      <MuseumWalk />
      <noscript>
        <style>{".walk-track {display:none}"}</style>
        <section className="page">
          <h1>Blood &amp; Betrayal</h1>
          <p>Money can be recovered. Lives cannot.</p>
          {rooms.map((room) => (
            <article
              key={room.id}
              id={"read-" + room.id}
              className="walk-reading"
            >
              <h2>{room.name}</h2>
              <p>{room.date}</p>
              <p>{room.intro}</p>
              {room.photo && (
                <figure>
                  <img
                    src={"/media-lite/" + room.photo + ".webp"}
                    alt={photos[room.photo].caption}
                    loading="lazy"
                  />
                  <figcaption>{photos[room.photo].credit}</figcaption>
                </figure>
              )}
              {room.links.map(([label, url]) => (
                <p key={url}>
                  <a href={url}>{label} →</a>
                </p>
              ))}
              {room.sources && (
                <details>
                  <summary>Content warning · death and injury</summary>
                  {room.sources.map((s) => (
                    <p key={s.url}>
                      <a href={s.url}>
                        {s.label} · {s.publisher}
                      </a>
                    </p>
                  ))}
                </details>
              )}
            </article>
          ))}
        </section>
      </noscript>
      <section className="museum-exit" id="explore">
        <div>
          <span className="museum-kicker">Beyond the gallery</span>
          <h2>Continue your visit.</h2>
        </div>
        <div>
          {[
            ["Case archive", "/archive"],
            ["Wall of names", "/memorial"],
            ["Evidence room", "/evidence"],
            ["Then & now", "/then-and-now"],
            ["Institutional network", "/network"],
            ["Public rights resources", "/your-rights"],
          ].map(([name, url]) => (
            <a href={url} key={url}>
              {name}
              <Icon name="arrow" />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
