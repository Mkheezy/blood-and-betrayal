// The invented architecture and the documentary print are independent image layers.
export function GalleryTableau({
  image,
  small,
  caption,
  onInspect,
  mounted = false,
}: {
  image: string;
  small?: string;
  caption: string;
  onInspect?: () => void;
  mounted?: boolean;
}) {
  return (
    <div className={mounted ? "gallery-alcove" : "entry-tableau"}>
      <div className="entry-perspective">
        <picture>
          <source
            media="(max-width: 700px)"
            srcSet="/museum/entrance-architecture-small.webp"
          />
          <img
            className="entry-stone"
            src="/museum/entrance-architecture.webp"
            alt=""
            fetchPriority="high"
          />
        </picture>
        <button
          type="button"
          className={"tableau-frame" + (mounted ? " gallery-wall-print" : "")}
          onClick={onInspect}
          disabled={!onInspect}
          aria-label={"Inspect " + caption}
        >
          <picture>
            {small && <source media="(max-width: 700px)" srcSet={small} />}
            <img className="tableau-original" src={image} alt={caption} />
          </picture>
        </button>
      </div>
    </div>
  );
}
