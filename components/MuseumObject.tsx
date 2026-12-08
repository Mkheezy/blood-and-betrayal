import { exhibits, caseReadings, sourceNote } from "@/lib/interpretation";
import { photos, type CaseRecord } from "@/lib/model";
import { CollectionPlate } from "./CollectionPlate";

export function MuseumObject({ record }: { record: CaseRecord }) {
  const plate = exhibits.find((p) => p.caseId === record.id);
  if (plate) return <CollectionPlate plate={plate} wall />;
  if (record.photo) {
    const p = photos[record.photo];
    return (
      <figure className="reading-cemetery mounted-object">
        <img src={"/media/" + p.id + ".webp"} alt={p.caption} />
        <figcaption>
          {p.caption}
          <small>
            {p.credit} · {p.license}
          </small>
          <a href={"/evidence/photo-" + p.id}>Photographic record →</a>
        </figcaption>
      </figure>
    );
  }
  const ref = caseReadings[record.id].sections[0].refs[0];
  const source = sourceNote(ref, record.id);
  return (
    <aside className="document-object">
      <span className="museum-kicker">Document record</span>
      <h3>{source.title}</h3>
      <p>{source.publisher}</p>
      <p>{source.locator}</p>
      <a href={"/evidence/" + record.id}>Examine the source record →</a>
    </aside>
  );
}
