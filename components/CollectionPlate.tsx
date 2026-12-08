"use client";
import { useRef, useState } from "react";
import { ExhibitPrint, type ExhibitPlate } from "./ExhibitPrint";

export function CollectionPlate({
  plate,
  wall = false,
  initiallyOpen = false,
  onMountImage,
  onHide,
}: {
  plate: ExhibitPlate;
  wall?: boolean;
  initiallyOpen?: boolean;
  onMountImage?: (image: HTMLImageElement) => void;
  onHide?: () => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const container = useRef<HTMLElement>(null);
  const visible = open || !plate.warning;
  return (
    <section
      ref={container}
      id={plate.id}
      className={"collection-plate" + (wall ? " wall-print" : "")}
      data-revealed={visible}
    >
      <div className="plate-warning">
        {plate.warning && (
          <span className="museum-kicker">Content warning</span>
        )}
        <h3>{plate.title}</h3>
        {plate.warning && (
          <>
            <p>{plate.warning}</p>
            <button
              type="button"
              className="walk-cta js-plate-toggle"
              aria-expanded={open}
              onClick={() => {
                if (open) onHide?.();
                setOpen(!open);
              }}
            >
              {open ? "Hide photograph" : "Reveal photograph"}
            </button>
            <noscript>
              <style>{".js-plate-toggle{display:none!important}"}</style>
              <form action={"/museum/photograph/" + plate.id}>
                <button className="walk-cta" name="view" value="yes">
                  Reveal photograph
                </button>
              </form>
            </noscript>
          </>
        )}
      </div>
      {visible && <ExhibitPrint plate={plate} />}
      {visible && onMountImage && (
        <button
          className="walk-cta mount-print"
          type="button"
          onClick={() => {
            const image = container.current?.querySelector<HTMLImageElement>(
              ".collection-original img",
            );
            if (image) onMountImage(image);
          }}
        >
          View on the gallery wall
        </button>
      )}
      <p className="plate-context">{plate.context}</p>
      <details className="local-citation">
        <summary>Image credit and usage rights</summary>
        <p>
          {plate.credit}. {plate.date}. {plate.presentation}.{" "}
          {plate.sourceDateNote}
        </p>
        <p>
          {plate.license} ·{" "}
          <span className="source-address">{plate.terms}</span>
        </p>
        <p className="source-address">{plate.source}</p>
        <a href={"/corrections?record=" + encodeURIComponent(plate.id)}>
          Request an image review →
        </a>
      </details>
    </section>
  );
}
