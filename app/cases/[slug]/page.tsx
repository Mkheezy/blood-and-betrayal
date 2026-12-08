import { CaseReading } from "@/components/CaseReading";
import { cache } from "react";
import { notFound } from "next/navigation";
import {
  records,
  people,
  citations,
  photos,
  proceedings,
  sluggify,
} from "@/lib/model";
import { publishedCases } from "@/lib/published";
import { Label, Heading, Source, Icon } from "@/components/Shared";
import { ExhibitMotion } from "@/components/Motion";
export function generateStaticParams() {
  return records.map((r) => ({ slug: r.id }));
}
const getCase = cache(async (slug: string) => {
  const record = (await publishedCases()).find((entry) => entry.id === slug);
  if (!record) notFound();
  return record;
});

type CasePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CasePageProps) {
  const record = await getCase((await params).slug);
  return { title: record.title };
}

const titles = [
  "People and community",
  "Life and circumstances",
  "What the record establishes",
  "Institutional responsibility",
  "Warnings and decisions",
  "Investigations and findings",
  "Legal proceedings",
  "Institutional responses",
  "Open questions",
  "Latest documented development",
  "Source library",
];
export default async function Page({ params }: CasePageProps) {
  const r = await getCase((await params).slug);
  const members = people.filter((p) => p.caseId === r.id),
    events = proceedings.filter((m) => m.caseId === r.id),
    latest = events.at(-1);
  const parts = [
    members.length ? (
      <div>
        {members.map((p) => (
          <p key={p.name}>
            <a className="inline-link" href={"/memorial/" + sluggify(p.name)}>
              {p.name}
            </a>{" "}
            · {p.job}
          </p>
        ))}
      </div>
    ) : (
      <p>{citations(r)[0]?.text}</p>
    ),
    members.length ? (
      <>
        {members.map((p) => (
          <details key={p.name}>
            <summary>{p.name}</summary>
            <div>
              <p>{p.bio}</p>
              <Source url={p.url}>Biographical source</Source>
            </div>
          </details>
        ))}
      </>
    ) : (
      <p>
        {r.date} · {r.administration}. Read the source account for the wider
        historical circumstances.
      </p>
    ),
    <div>
      {citations(r).map((c) => (
        <p key={c.id}>
          {c.text} <Source url={c.url}>Source</Source>
        </p>
      ))}
    </div>,
    <dl>
      <dt>Institution</dt>
      <dd>{r.institution}</dd>
      <dt>Administration</dt>
      <dd>{r.administration}</dd>
      <dt>Record category</dt>
      <dd>{r.category}</dd>
    </dl>,
    <p>
      {r.id === "esidimeni"
        ? "The provincial decision to end the Life Esidimeni contract forms part of the inquest record."
        : "A separate record of prior warnings or decisions is awaiting editorial verification."}
    </p>,
    <p>
      {events.find((m) => /report|finding/i.test(m.kind))?.text ||
        "See the linked historical account. A separate official finding has yet to be catalogued here."}
    </p>,
    events.length ? (
      <>
        {events.map((m) => (
          <article className="timeline-entry" key={m.date}>
            <Label>
              {m.date} · {m.kind}
            </Label>
            <p>{m.text}</p>
            <Source url={m.url}>{m.source}</Source>
            {m.hold && (
              <small className="block-note">
                Original-source retrieval pending.
              </small>
            )}
          </article>
        ))}
      </>
    ) : (
      <p>
        Case-specific proceedings are awaiting verification for this edition.
      </p>
    ),
    <p>
      An attributed response can be submitted for editorial review through the{" "}
      <a className="inline-link" href="/corrections">
        right-of-reply process
      </a>
      .
    </p>,
    <p>
      {r.id === "deokaran"
        ? "The evidence held here establishes the six convictions. Responsibility for commissioning the murder requires separately verified evidence."
        : "Subsequent developments and additional first-person accounts remain open for source review."}
    </p>,
    latest ? (
      <>
        <p>
          {latest.date} · {latest.kind}. {latest.text}
        </p>
        <Source url={latest.url}>{latest.source}</Source>
      </>
    ) : (
      <p>The latest independently checked update is awaiting research.</p>
    ),
    <>
      <Source url={r.url}>{r.source}</Source>
      <p>
        <a className="inline-route" href={"/evidence/" + r.id}>
          Open annotated source record <Icon name="arrow" />
        </a>
      </p>
      {r.photo && (
        <a className="inline-link" href={"/evidence/photo-" + r.photo}>
          Photographic provenance
        </a>
      )}
    </>,
  ];
  return (
    <>
      <ExhibitMotion />
      <div className="reading-bar" data-reading />
      <div className="page">
        <a className="jump" href="/archive">
          ← Archive index
        </a>
        <a className="jump case-museum" href={"/museum/" + r.id}>
          Open the museum reading →
        </a>
        <Heading kicker={r.era + " archive · " + r.date} title={r.title}>
          {r.category} · {r.institution}
        </Heading>
      </div>
      <div className="case-catalogue">
        <CaseReading id={r.id} contextPlate={false} />
      </div>
      {r.photo && (
        <figure className="case-banner">
          <img
            className="case-plate"
            src={"/media/" + r.photo + ".webp"}
            alt={photos[r.photo].caption}
          />
          <figcaption>
            <a href={"/evidence/photo-" + r.photo}>
              {photos[r.photo].caption} · {photos[r.photo].credit} ↗
            </a>
          </figcaption>
        </figure>
      )}
      <div className="page reading-cols">
        <aside className="chapter-aside">
          <Label>Inside this record</Label>
          {titles.map((t, i) => (
            <a key={t} href={"#part-" + i}>
              {String(i + 1).padStart(2, "0")}　{t}
            </a>
          ))}
          <a className="outline" href={"/evidence/" + r.id}>
            Evidence room ↗
          </a>
        </aside>
        <div>
          {parts.map((part, i) => (
            <section className="case-section" key={i} id={"part-" + i}>
              <Label>Chapter {String(i + 1).padStart(2, "0")}</Label>
              <h2 data-reveal>{titles[i]}</h2>
              {part}
              {[0, 1, 3, 4, 5].includes(i) && (
                <Source url={r.url}>{r.source}</Source>
              )}
            </section>
          ))}
          <div className="mini-nav">
            <a href="/then-and-now">Historical comparisons</a>
            <a href="/network">Related institutions</a>
            <a href="/timeline">Historical chronology</a>
          </div>
        </div>
      </div>
    </>
  );
}
