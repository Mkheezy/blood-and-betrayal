import type { CSSProperties } from "react";
import captured from "@/lib/tour-viewpoints.json";
import type { TourWork } from "@/lib/tour";

type Viewpoint = {
  size: [number, number];
  pin: [number, number];
  hotspots: { index: number; polygon: [number, number][] }[];
};
const views = captured as unknown as Record<string, Viewpoint>;

export function TourViewpoint({
  id,
  index,
  works,
  interactive,
  inspect,
}: {
  id: string;
  index: number;
  works: TourWork[];
  interactive: boolean;
  inspect: (index: number) => void;
}) {
  const view = views[id],
    small = views[id + "-small"];
  const style = {
    "--large-aspect": (view?.size[0] || 1440) / (view?.size[1] || 755),
    "--small-aspect": (small?.size[0] || 450) / (small?.size[1] || 691),
  } as CSSProperties;
  return (
    <div className="static-camera" style={style}>
      <picture className="tour-view-still">
        <source
          media="(max-width:650px)"
          srcSet={"/tour/views/" + id + "-small.webp"}
        />
        <img src={"/tour/views/" + id + ".webp"} alt="" fetchPriority="high" />
      </picture>
      {interactive &&
        [
          [view, "large"],
          [small, "small"],
        ].map(([vp, device]) => {
          const v = vp as Viewpoint | undefined;
          const shapes = v?.hotspots || [
            {
              index,
              polygon: [
                [0.45, 0.2],
                [0.93, 0.2],
                [0.93, 0.77],
                [0.45, 0.77],
              ],
            },
          ];
          return (
            <div
              key={device as string}
              className={"static-geometry static-" + device}
            >
              {shapes
                .slice()
                .reverse()
                .map((s) => {
                  const w = works[s.index];
                  if (!w) return null;
                  const xs = s.polygon.map(([x]) => x),
                    ys = s.polygon.map(([, y]) => y);
                  const left = Math.min(...xs),
                    top = Math.min(...ys),
                    width = Math.max(...xs) - left,
                    height = Math.max(...ys) - top;
                  if (width <= 0 || height <= 0) return null;
                  const clipPath =
                    "polygon(" +
                    s.polygon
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
                      key={s.index}
                      type="button"
                      className="static-work"
                      aria-label={"Open wall photograph of " + w.title}
                      onClick={() => inspect(s.index)}
                      style={{
                        left: left * 100 + "%",
                        top: top * 100 + "%",
                        width: width * 100 + "%",
                        height: height * 100 + "%",
                        clipPath,
                      }}
                    />
                  );
                })}
              <button
                className="photo-pin static-pin"
                style={{
                  left: (v?.pin[0] || 68) + "%",
                  top: (v?.pin[1] || 52) + "%",
                }}
                onClick={() => inspect(index)}
                aria-label={"Inspect " + works[index].title + " photograph"}
              >
                <span className="pin-disc">+</span>
                <span className="pin-hint">Inspect {works[index].title}</span>
              </button>
            </div>
          );
        })}
    </div>
  );
}
