import { caseReadings, exhibits, sourceNote } from "@/lib/interpretation";
import { caseById, photos } from "@/lib/model";
import { CollectionPlate } from "./CollectionPlate";

export function CaseReading({
  id,
  heading = "h2",
  showPlates = true,
  contextPlate = true,
}: {
  id: string;
  heading?: "h2" | "h3";
  showPlates?: boolean;
  contextPlate?: boolean;
}) {
  const guide = caseReadings[id],
    record = caseById(id);
  if (!guide || !record) return null;
  const refs = [...new Set(guide.sections.flatMap((p) => p.refs))];
  const Heading = heading;
  const holdings = exhibits.filter((h) => h.caseId === id);
  const plates = holdings.map((p) => <CollectionPlate key={p.id} plate={p} />);
  return (
    <article
      className="case-reading"
      aria-label={record.title + " gallery reading"}
    >
      <div className="museum-kicker">
        {record.date} · {record.institution}
      </div>
      <Heading className="reader-title">{guide.title}</Heading>
      {guide.sections.map((p, i) => (
        <section
          key={p.title}
          id={"passage-" + (i + 1)}
          className="reading-passage"
        >
          <h3>{p.title}</h3>
          <p>{p.text}</p>
          <details className="local-citation">
            <summary>Source note {i + 1}</summary>
            {p.refs.map((ref) => {
              const s = sourceNote(ref, id);
              return (
                <p key={ref}>
                  <strong>{s.publisher}.</strong> {s.title}. {s.locator}.
                </p>
              );
            })}
          </details>
        </section>
      ))}
      {id === "marikana" && (
        <details className="local-citation forensic-note">
          <summary>
            Content warning · Read the account of Noki’s injuries
          </summary>
          <p>
            Nick Davies reported that Noki was struck by fourteen bullets in his
            face, neck and legs. His fellow worker Mzoxolo Magidiwana, who
            survived the shooting, remembered seeing him lying face down, his
            green blanket caught around one shoulder.
          </p>
          <p>
            {sourceNote("nick", id).publisher} · 19 May 2015. The family’s
            submission places his death at the first shooting scene.
          </p>
        </details>
      )}
      {showPlates && plates}
      {contextPlate &&
        !holdings.length &&
        (record.photo ? (
          <figure className="reading-cemetery">
            <img
              src={"/media/" + record.photo + ".webp"}
              loading="lazy"
              alt={photos[record.photo].caption}
            />
            <figcaption>
              {photos[record.photo].caption} · {photos[record.photo].credit} ·{" "}
              {photos[record.photo].license}
            </figcaption>
          </figure>
        ) : (
          <p className="plate-context">
            A photograph with documented reproduction rights has yet to enter
            the collection for this subject.
          </p>
        ))}
      <details className="local-citation bibliography">
        <summary>Catalogue references</summary>
        {refs.map((ref) => {
          const s = sourceNote(ref, id);
          return (
            <p key={ref}>
              <strong>{s.title}</strong>
              <br />
              {s.publisher}. {s.locator}.<br />
              <span className="source-address">{s.url}</span>
            </p>
          );
        })}
      </details>
    </article>
  );
}
