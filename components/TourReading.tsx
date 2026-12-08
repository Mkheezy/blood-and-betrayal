import { CorrectionForm } from "./CorrectionForm";
import type { TourWork } from "@/lib/tour";

export function TourReading({
  work,
  sequence,
  total,
  inbox,
}: {
  work: TourWork;
  sequence: number;
  total: number;
  inbox: boolean;
}) {
  return (
    <article className="reading-interior">
      <p className="tour-label">
        Exhibit {String(sequence).padStart(2, "0")} /{" "}
        {String(total).padStart(2, "0")} <span> · </span> {work.year}
      </p>
      <h2 id="tour-dialog-title">{work.title}</h2>
      <p className="reading-place">
        {work.date} <span> / </span> {work.location}
      </p>
      <figure className="reader-print">
        {work.image && <img src={work.image} alt={work.caption} />}
        <figcaption>
          {work.caption}
          <small>
            {work.credit} · {work.license}
          </small>
        </figcaption>
      </figure>
      <div className="tour-prose">
        {work.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {work.relatedPrint && (
        <figure className="reader-print">
          <img
            src={work.relatedPrint.image}
            alt={work.relatedPrint.caption}
            loading="lazy"
          />
          <figcaption>
            {work.relatedPrint.caption}
            <small>
              {work.relatedPrint.credit} · {work.relatedPrint.license}
            </small>
          </figcaption>
        </figure>
      )}
      {work.comparison && (
        <aside className="tour-comparison">
          <p className="tour-label">Historical comparison</p>
          <h3>{work.comparison.title}</h3>
          <figure>
            <img
              src={work.comparison.image}
              alt={work.comparison.caption}
              loading="lazy"
            />
            <figcaption>
              {work.comparison.caption}
              <small>{work.comparison.credit}</small>
            </figcaption>
          </figure>
          <p>{work.comparison.text}</p>
        </aside>
      )}
      <details className="tour-references">
        <summary>Sources &amp; photograph credit</summary>
        <ol>
          {work.sources.map((s, i) => (
            <li key={i}>
              {s.title}
              <small>{s.url}</small>
            </li>
          ))}
          {work.photoSource && (
            <li>
              Photographic record · {work.credit} · {work.license}
              <small>{work.photoSource}</small>
            </li>
          )}
          {work.comparison && (
            <li>
              Historical comparison photograph · {work.comparison.credit}
              <small>{work.comparison.url}</small>
            </li>
          )}
        </ol>
      </details>
      <details className="tour-references">
        <summary>Request a correction or image review</summary>
        <CorrectionForm record={work.id} connected={inbox} />
      </details>
    </article>
  );
}
