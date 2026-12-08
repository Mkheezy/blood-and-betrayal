import {
  constitution,
  originals,
  rights,
  people,
  sluggify,
  photos,
  type Person,
} from "@/lib/model";
import { Label, PhotoImage, Source, Icon } from "./Shared";
export function Mandela() {
  return (
    <aside className="quote-exhibit">
      <div>
        <Label>Quotation exhibit · September 1993</Label>
        <blockquote>
          “If an ANC government does not deliver the goods, you must do what you
          did to the apartheid regime.”
        </blockquote>
        <p>Nelson Mandela, as reported by Green Left, September 1993.</p>
        <Source url={originals.quote}>Read the original reporting</Source>
        <details>
          <summary>Provenance of the wording</summary>
          <p>
            The contemporary report describes Mandela addressing the COSATU
            special congress. The popular alternative wording circulating online
            has yet to be independently authenticated through an original
            recording.
          </p>
          <Source url={originals.check}>
            Africa Check · attribution review
          </Source>
        </details>
      </div>
    </aside>
  );
}
export function Rights() {
  return (
    <div className="rights">
      {rights.map(([title, section, text]) => (
        <details key={section}>
          <summary>
            <span className="date">§ {section}</span>
            {title}
          </summary>
          <div>
            <p>{text}</p>
            <Source url={constitution}>Constitution of South Africa</Source>
          </div>
        </details>
      ))}
    </div>
  );
}
export function NameWall({ members = people }: { members?: Person[] }) {
  return (
    <div className="wall">
      {members.map((p, i) => (
        <a
          href={"/memorial/" + sluggify(p.name)}
          key={p.name}
          style={{ animationDelay: i * 0.045 + "s" }}
        >
          <small>{p.date}</small>
          <strong>{p.name}</strong>
          {p.job && <span>{p.job}</span>}
          <Icon name="external" />
        </a>
      ))}
    </div>
  );
}
export function FilmPlate({ id }: { id: string }) {
  return (
    <figure className="film-plate">
      <div className="film-label">
        <span>35 MM</span>
        <span>Photographic collection</span>
        <span>◆</span>
      </div>
      <a
        href={"/evidence/photo-" + id}
        aria-label={"Inspect photograph. " + photos[id].caption}
      >
        <PhotoImage id={id} />
      </a>
      <figcaption>
        {photos[id].caption}
        <small>
          {photos[id].credit} · {photos[id].license}
        </small>
      </figcaption>
    </figure>
  );
}
