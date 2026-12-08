import { photos, type CaseRecord } from "@/lib/model";
export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const shapes: Record<string, React.ReactNode> = {
    arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
    external: <path d="M5 19 19 5M6 5h13v13" />,
    play: <path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none" />,
    menu: <path d="M3 6h18M3 12h18M3 18h18" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6.5" />
        <path d="m15 15 6 6" />
      </>
    ),
    down: <path d="M12 3v17m-6-6 6 6 6-6" />,
    frame: (
      <>
        <path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    close: <path d="m5 5 14 14M19 5 5 19" />,
    motion: (
      <>
        <path d="M3 7h6M2 12h4m-2 5h5" />
        <circle cx="15" cy="12" r="6" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name] || shapes.arrow}
    </svg>
  );
}
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Blood and Betrayal home">
      <img src="/mark.svg" alt="" />
      BLOOD <em>&amp;</em> BETRAYAL
    </a>
  );
}
export function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="eyebrow">
      <i />
      {children}
    </div>
  );
}
export function Heading({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <Label>{kicker}</Label>
      <h1>
        {title}
        <b>.</b>
      </h1>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Source({
  url,
  children,
}: {
  url: string;
  children: React.ReactNode;
}) {
  return (
    <a className="reference" target="_blank" rel="noreferrer" href={url}>
      {children}
      <Icon name="external" size={14} />
    </a>
  );
}
export function PhotoImage({
  id,
  priority = false,
}: {
  id: string;
  priority?: boolean;
}) {
  return (
    <img
      src={"/media/" + id + ".webp"}
      alt={photos[id].caption}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}
export function ImagePlate({ id }: { id: string }) {
  return (
    <figure className="plate">
      <a href={"/evidence/photo-" + id}>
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
export function RecordRow({ r }: { r: CaseRecord }) {
  return (
    <a className="record-row" href={"/cases/" + r.id}>
      <span className="date">{r.date}</span>
      <span>
        <strong>{r.title}</strong>
        <small>
          {r.category} · {r.institution}
        </small>
      </span>
      <Icon name="arrow" />
    </a>
  );
}
