"use client";
import { useState, useRef, useEffect } from "react";
export function Reader({ pages, title }: { pages: string[]; title: string }) {
  const [index, go] = useState(0),
    [query, setQuery] = useState(""),
    [zoom, setZoom] = useState(1),
    [expanded, setExpanded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const ids = pages
    .map((s, i) =>
      s.toLowerCase().includes(query.trim().toLowerCase()) ? i : -1,
    )
    .filter((i) => i >= 0);
  const idx = ids.includes(index) ? index : ids[0],
    position = ids.indexOf(idx);
  const term = query.trim(),
    text = pages[idx] || "No matching passages.";
  const rx = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts =
    term && ids.length ? text.split(new RegExp("(" + rx + ")", "ig")) : [text];
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return (
    <div className={"reader" + (expanded ? " expanded" : "")} ref={ref}>
      <div className="reader-tools">
        <input
          type="search"
          aria-label="Search within document"
          placeholder="Find a passage"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            go(0);
          }}
        />
        <button disabled={position <= 0} onClick={() => go(ids[position - 1])}>
          ← Previous
        </button>
        <button
          disabled={position < 0 || position >= ids.length - 1}
          onClick={() => go(ids[position + 1])}
        >
          Next →
        </button>
        <button
          disabled={zoom >= 1.8}
          onClick={() => setZoom((n) => Math.min(1.8, n + 0.2))}
          aria-label="Zoom in"
        >
          A+
        </button>
        <button
          disabled={zoom <= 0.8}
          onClick={() => setZoom((n) => Math.max(0.8, n - 0.2))}
          aria-label="Zoom out"
        >
          A−
        </button>
        <button
          onClick={async () => {
            if (document.fullscreenElement) await document.exitFullscreen();
            else if (expanded) setExpanded(false);
            else
              try {
                await ref.current!.requestFullscreen();
              } catch {
                setExpanded(true);
              }
          }}
        >
          Full screen / close
        </button>
      </div>
      <p className="result-count" role="status">
        {ids.length
          ? "Page " + (idx + 1) + " of " + pages.length
          : "No results"}
        {term && " · " + ids.length + " matching pages"}
      </p>
      <article className="doc-surface" style={{ fontSize: zoom + "rem" }}>
        <div className="label-small">{title}</div>
        <p style={{ whiteSpace: "pre-wrap" }}>
          {parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}
        </p>
      </article>
    </div>
  );
}
