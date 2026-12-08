"use client";
import { useState, useRef, useEffect } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { locations, caseById, type Location } from "@/lib/model";
import { Select } from "./FilterCatalogue";
import { RecordRow } from "./Shared";
import boundary from "@/lib/south-africa.json";
const shape = boundary as Feature<Geometry>,
  projection = geoMercator().fitExtent(
    [
      [18, 18],
      [580, 340],
    ],
    shape,
  );
function InteractiveMap({ points }: { points: Location[] }) {
  const el = useRef<HTMLDivElement>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let released = false,
      remove = () => {};
    (async () => {
      try {
        const { Map, Marker, NavigationControl } = await import("maplibre-gl");
        if (released || !el.current) return;
        const map = new Map({
          container: el.current,
          center: [25, -29],
          zoom: 4,
          style: {
            version: 8,
            sources: { za: { type: "geojson", data: shape } },
            layers: [
              {
                id: "bg",
                type: "background",
                paint: { "background-color": "#191b18" },
              },
              {
                id: "land",
                type: "fill",
                source: "za",
                paint: { "fill-color": "#41443c" },
              },
              {
                id: "outline",
                type: "line",
                source: "za",
                paint: { "line-color": "#aca99a" },
              },
            ],
          },
          attributionControl: false,
          scrollZoom: false,
        });
        remove = () => map.remove();
        map.addControl(new NavigationControl());
        points.forEach((p) => {
          const a = document.createElement("a");
          a.className = "map-pin";
          a.href = "/cases/" + p.id;
          a.title = caseById(p.id)!.title;
          a.setAttribute("aria-label", a.title);
          new Marker({ element: a }).setLngLat(p.coordinates).addTo(map);
        });
      } catch {
        if (!released)
          setError(
            "The interactive map is unavailable on this device. The case list remains available.",
          );
      }
    })();
    return () => {
      released = true;
      remove();
    };
  }, [points]);
  return (
    <>
      <div ref={el} className="map-box" />
      {error && <p role="status">{error}</p>}
    </>
  );
}
export function Geography() {
  const [filters, set] = useState<Record<string, string>>({}),
    [mode, choose] = useState("atlas");
  const rows = locations.map((p) => ({
    ...p,
    category: caseById(p.id)!.category,
    institution: caseById(p.id)!.institution,
  }));
  const fields = [
    "province",
    "municipality",
    "year",
    "category",
    "institution",
    "status",
  ] as const;
  const pts = rows.filter((p) =>
    fields.every((k) => !filters[k] || String(p[k]) === filters[k]),
  );
  return (
    <>
      <div className="filters">
        {fields.map((k) => (
          <Select
            key={k}
            label={k}
            options={rows.map((p) => String(p[k]))}
            value={filters[k] || ""}
            onChange={(v) => set({ ...filters, [k]: v })}
          />
        ))}
      </div>
      <div className="chipline">
        {[
          ["atlas", "Geographic index"],
          ["map", "Interactive map"],
          ["list", "List only"],
        ].map(([v, l]) => (
          <button
            className="toolbar-button"
            aria-pressed={mode === v}
            key={v}
            onClick={() => choose(v)}
          >
            {l}
          </button>
        ))}
      </div>
      {mode === "atlas" && (
        <svg
          viewBox="0 0 600 360"
          className="atlas"
          aria-label="South Africa geographic case index"
        >
          <path
            d={geoPath(projection)(shape) || ""}
            fill="#373b33"
            stroke="#8b8e7e"
          />
          {pts.map((p) => {
            const [x, y] = projection(p.coordinates)!;
            return (
              <a
                href={"/cases/" + p.id}
                key={p.id}
                aria-label={caseById(p.id)!.title}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={6}
                  fill="#dc6570"
                  stroke="#171815"
                  strokeWidth={2}
                />
                <title>{caseById(p.id)!.title}</title>
              </a>
            );
          })}
        </svg>
      )}
      {mode === "map" && <InteractiveMap points={pts} />}
      <p className="mapkey">
        Approximate locality centres · Boundary © Natural Earth (public domain)
      </p>
      <p className="result-count" role="status">
        {pts.length} places
      </p>
      {pts.map((p) => (
        <RecordRow key={p.id} r={caseById(p.id)!} />
      ))}
    </>
  );
}
