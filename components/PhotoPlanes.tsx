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
  return (
    <>
      {hotspots
        .slice()
        .reverse()
        .map(({ index, polygon }) => {
          const item = items[index];
          if (!item) return null;
          const xs = polygon.map(([x]) => x),
            ys = polygon.map(([, y]) => y);
          const left = Math.min(...xs),
            top = Math.min(...ys),
            width = Math.max(...xs) - left,
            height = Math.max(...ys) - top;
          if (width <= 0 || height <= 0) return null;
          const clipped =
            "polygon(" +
            polygon
              .map(
                ([x, y]) =>
                  ((x - left) * 100) / width +
                  "% " +
                  ((y - top) * 100) / height +
                  "%",
              )
              .join(",") +
            ")";
          return (
            <button
              key={index}
              type="button"
              className="static-work"
              aria-label={
                verb + " " + item.title + (verb === "Enter" ? " room" : "")
              }
              style={{
                left: left * 100 + "%",
                top: top * 100 + "%",
                width: width * 100 + "%",
                height: height * 100 + "%",
                clipPath: clipped,
              }}
              onClick={() => onSelect(index)}
            />
          );
        })}
    </>
  );
}
