import { PhotoPlanes, SpatialTarget, type ProjectedWork } from "./PhotoPlanes";
import type { CSSProperties } from "react";
import captured from "@/lib/tour-viewpoints.json";
import type { TourWork } from "@/lib/tour";

type Viewpoint = {
  size: [number, number];
  pin: [number, number];
  plaques?: ProjectedWork[];
  lift?: [number, number][][];
  hotspots: { index: number; polygon: [number, number][] }[];
};
const views = captured as unknown as Record<string, Viewpoint>;

export function TourViewpoint({
  id,
  index,
  works,
  interactive,
  inspect,
  onLift,
  onPlaque,
}: {
  id: string;
  index: number;
  works: TourWork[];
  interactive: boolean;
  inspect: (index: number) => void;
  onLift: () => void;
  onPlaque: (index: number) => void;
}) {
  const atLift = id.startsWith("lift-");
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
          const shapes =
            v?.hotspots ||
            (atLift
              ? []
              : [
                  {
                    index,
                    polygon: [
                      [0.45, 0.2],
                      [0.93, 0.2],
                      [0.93, 0.77],
                      [0.45, 0.77],
                    ],
                  },
                ]);
          return (
            <div
              key={device as string}
              className={"static-geometry static-" + device}
            >
              {v?.lift?.map((poly, i) => (
                <SpatialTarget
                  key={i}
                  polygon={poly}
                  label="Open the lift controls"
                  onSelect={onLift}
                />
              ))}
              {v?.plaques?.map((spot) => (
                <SpatialTarget
                  key={"plaque-" + spot.index}
                  polygon={spot.polygon}
                  label={
                    "Enlarge the wall plaque for " + works[spot.index].title
                  }
                  onSelect={() => onPlaque(spot.index)}
                />
              ))}
              <PhotoPlanes
                hotspots={shapes as ProjectedWork[]}
                items={works}
                onSelect={inspect}
                verb="Enter"
              />
              {!atLift && (
                <button
                  className="photo-pin static-pin"
                  style={{
                    left: (v?.pin[0] || 68) + "%",
                    top: (v?.pin[1] || 52) + "%",
                  }}
                  onClick={() => inspect(index)}
                  aria-label={"Enter " + works[index].title + " room"}
                >
                  <span className="pin-disc">↗</span>
                  <span className="pin-hint">Enter {works[index].title}</span>
                </button>
              )}
            </div>
          );
        })}
    </div>
  );
}
