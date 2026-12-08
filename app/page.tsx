import { Gallery } from "@/components/Gallery";
import { people, records, routes, photos, caseById } from "@/lib/model";
import { Brand, Label, Icon, PhotoImage, RecordRow } from "@/components/Shared";
import { FilmPlate, Mandela, NameWall, Rights } from "@/components/Exhibits";
import { ExhibitMotion } from "@/components/Motion";
const chapters = [
  ["opening", "Opening", "women"],
  ["before", "Before democracy", "pass"],
  ["transition", "The transition", "vote"],
  ["after", "After 1994", "marikana"],
  ["people", "The people", "graves"],
  ["public-record", "Public record", "ballot"],
  ["explore", "Explore further", "removal"],
];
function Chapter({
  n,
  title,
  intro,
  children,
}: {
  n: number;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section className="chapter-room" id={chapters[n - 1][0]}>
      <div className="room-head" data-reveal>
        <Label>Chapter {String(n).padStart(2, "0")} / 07</Label>
        <h2>
          {title}
          <b>.</b>
        </h2>
        <p>{intro}</p>
        <a className="jump" href="#reel">
          Chapter index ↑
        </a>
      </div>
      <div className="room-content">{children}</div>
    </section>
  );
}
export default function Home() {
  return (
    <>
      <ExhibitMotion />
      <section className="opening" id="opening">
        <div className="opening-grain" />
        <div className="opening-text">
          <Label>
            South Africa <span>/</span> An interactive documentary
          </Label>
          <h1 className="hero-title">
            <span>
              <strong>BLOOD</strong>
            </span>
            <span>
              <strong>
                <em>&amp;</em> BETRAYAL.
              </strong>
            </span>
          </h1>
          <p className="tagline" data-enter>
            Money can be recovered. <em>Lives cannot.</em>
          </p>
          <div className="hero-actions" data-enter>
            <a className="primary" href="#before">
              <Icon name="play" />
              Enter exhibition
            </a>
            <a href="/archive" className="skipintro">
              Skip introduction <Icon name="external" />
            </a>
          </div>
        </div>
        <figure className="opening-print" data-enter>
          <div className="print-head">
            <span>Photographic record</span>
            <span>South Africa · 1956</span>
          </div>
          <a
            className="print-photo"
            href="/evidence/photo-women"
            aria-label="Examine the 1956 anti-pass demonstration photograph"
          >
            <div data-parallax>
              <PhotoImage id="women" priority />
            </div>
            <i className="corner tl" />
            <i className="corner br" />
          </a>
          <figcaption>
            <span>
              <b>01</b> Women demonstrate against pass laws, 1956.
            </span>
            <small>Anefo / Nationaal Archief</small>
          </figcaption>
        </figure>
      </section>
      <section
        className="chapter-console"
        id="reel"
        aria-label="Documentary chapter index"
      >
        <div className="console-title">
          <span className="red-dot" />
          CHAPTER INDEX <small>01 — 07</small>
        </div>
        <div className="film-nav">
          {chapters.map(([id, title, img], i) => (
            <a href={"#" + id} key={id}>
              <span>0{i + 1}</span>
              {title}
              <i />
            </a>
          ))}
        </div>
      </section>
      <section className="collection home-collection">
        <Label>Collection index</Label>
        <div className="section-title">
          <h2>
            Explore the archive<b>.</b>
          </h2>
          <a href="/archive">
            View full archive <Icon name="arrow" />
          </a>
        </div>
        <div className="cards">
          {[
            [
              "Apartheid South Africa",
              "Archive A",
              "1948 — 1994",
              "funeral",
              "/archive?era=Apartheid",
            ],
            [
              "Democratic South Africa",
              "Archive B",
              "1994 — PRESENT",
              "vote",
              "/archive?era=Democratic",
            ],
            [
              "The wall of names",
              "Memorial",
              "INDIVIDUAL STORIES",
              "graves",
              "/memorial",
            ],
          ].map(([t, l, d, img, url]) => (
            <a href={url} className="card" key={url}>
              <div className="card-img">
                <PhotoImage id={img} />
                <span>{l}</span>
                <span className="card-credit">{photos[img].credit}</span>
              </div>
              <div className="card-info">
                <small>{d}</small>
                <h3>
                  {t}
                  <Icon name="external" />
                </h3>
              </div>
            </a>
          ))}
        </div>
      </section>
      <Chapter
        n={2}
        title="Before democracy"
        intro="The passbook, the street and the prison. Read the history through photographs and the people who made them."
      >
        <Gallery
          ids={["pass", "women", "market", "removal", "funeral", "prison"]}
        />
        <a className="inline-route" href="/history">
          Enter the historical archive <Icon name="arrow" />
        </a>
      </Chapter>
      <Chapter
        n={3}
        title="The transition"
        intro="April 1994 marked the first national election with universal adult suffrage. The final Constitution followed in 1996."
      >
        <FilmPlate id="vote" />
        <a className="inline-route" href="/cases/election">
          Read the election record <Icon name="arrow" />
        </a>
        <Rights />
      </Chapter>
      <Mandela />
      <Chapter
        n={4}
        title="After 1994"
        intro="Three investigations, each with its own people, institutions and legal record."
      >
        {["marikana", "esidimeni", "deokaran"].map((id) => (
          <RecordRow key={id} r={caseById(id)!} />
        ))}
      </Chapter>
      <Chapter
        n={5}
        title="The people"
        intro="A name opens a life. The memorial brings the people in these records into view."
      >
        <NameWall members={people.slice(0, 4)} />
        <a href="/memorial" className="inline-route">
          Enter the wall of names <Icon name="arrow" />
        </a>
      </Chapter>
      <Chapter
        n={6}
        title="The public record"
        intro="Follow a case through a commission, an inquest or a court. Each milestone keeps its own date and source."
      >
        <div className="paper-panel">
          <Label>Accountability</Label>
          <h3>What happened next?</h3>
          <p>
            Read the documented milestones for Marikana, Babita Deokaran and
            Life Esidimeni.
          </p>
          <a className="inline-route" href="/accountability">
            Open accountability clocks <Icon name="arrow" />
          </a>
        </div>
      </Chapter>
      <Chapter
        n={7}
        title="Explore further"
        intro="Choose a record, an institution or a place to continue your investigation."
      >
        <div className="link-grid">
          {routes.slice(1, 12).map(([p, n]) => (
            <a className="outline" href={p} key={p}>
              {n}
              <Icon name="arrow" />
            </a>
          ))}
        </div>
      </Chapter>
    </>
  );
}
