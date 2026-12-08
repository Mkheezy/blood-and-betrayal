export type ProjectedWork = { index: number; polygon: [number, number][] };

export function PhotoPlanes({
  hotspots,
  items,
  onSelect,
  verb,
}: {
  hotspots: ProjectedWork[];
  items: { title: string }[];
  onSelect: (i: number) => void;
  verb: "Enter" | "Read";
}) {
  // Foreground works are painted last so they receive the pointer at an overlap.
  return (
    <>
      {hotspots
        .slice()
        .reverse()
        .map(({ index, polygon }) => {
          const item = items[index];
          if (!item) return null;
          return (
            <SpatialTarget
              key={index}
              polygon={polygon}
              label={
                verb + " " + item.title + (verb === "Enter" ? " room" : "")
              }
              onSelect={() => onSelect(index)}
            />
          );
        })}
    </>
  );
}

export function SpatialTarget({
  polygon,
  label,
  onSelect,
}: {
  polygon: [number, number][];
  label: string;
  onSelect: () => void;
}) {
  if (polygon.length < 3) return null;
  const xs = polygon.map((p) => p[0]),
    ys = polygon.map((p) => p[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const width = Math.max(...xs) - left,
    height = Math.max(...ys) - top;
  if (!width || !height) return null;
  const clipPath =
    "polygon(" +
    polygon
      .map(
        ([x, y]) =>
          ((x - left) * 100) / width + "% " + ((y - top) * 100) / height + "%",
      )
      .join(",") +
    ")";
  return (
    <span
      className="projected-target"
      style={{
        left: left * 100 + "%",
        top: top * 100 + "%",
        width: width * 100 + "%",
        height: height * 100 + "%",
      }}
    >
      <button
        type="button"
        className="static-work"
        aria-label={label}
        onClick={onSelect}
        style={{ clipPath }}
      />
    </span>
  );
}
