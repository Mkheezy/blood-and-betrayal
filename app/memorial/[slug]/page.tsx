import { publishedCases, publishedPeople } from "@/lib/published";
import { notFound } from "next/navigation";
import { people, sluggify, caseById } from "@/lib/model";
import { Heading, Source, RecordRow } from "@/components/Shared";
import { ExhibitMotion } from "@/components/Motion";
export function generateStaticParams() {
  return people.map((p) => ({ slug: sluggify(p.name) }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = (await publishedPeople()).find((p) => sluggify(p.name) === slug);
  if (!p) notFound();
  const related = (await publishedCases()).find((r) => r.id === p.caseId);
  const age = p.birth
    ? Math.floor((Date.parse(p.date) - Date.parse(p.birth)) / 31556952000)
    : null;
  return (
    <section className="page">
      <ExhibitMotion />
      <a className="jump" href="/memorial">
        ← Wall of names
      </a>
      <div data-enter>
        <Heading kicker="Individual memorial" title={p.name}>
          {p.job}
        </Heading>
      </div>
      <div className="book-layout">
        <div className="memorial-stone">
          <span>
            {p.name
              .split(" ")
              .map((s) => s[0])
              .join("")}
          </span>
          <small>Portrait awaiting permission</small>
        </div>
        <article className="article">
          <p>{p.bio}</p>
          <dl>
            {p.birth && (
              <>
                <dt>Born</dt>
                <dd>{p.birth}</dd>
              </>
            )}
            {age !== null && (
              <>
                <dt>Age at death</dt>
                <dd>{age}</dd>
              </>
            )}
            <dt>Died</dt>
            <dd>{p.date}</dd>
            <dt>Province of death</dt>
            <dd>{p.province} (present-day)</dd>
          </dl>
          <Source url={p.url}>Biographical record</Source>
          <h2>Related investigation</h2>
          {related && <RecordRow r={related} />}
        </article>
      </div>
    </section>
  );
}
