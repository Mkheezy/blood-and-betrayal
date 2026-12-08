"use client";
import { useState } from "react";
import { ExhibitPrint, type ExhibitPlate } from "./ExhibitPrint";

export function CollectionPlate({ plate }: { plate: ExhibitPlate }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="collection-plate" id={plate.id}>
      {plate.warning ? (
        <div className="plate-warning">
          <span className="museum-kicker">Content warning</span>
          <h3>{plate.title}</h3>
          <p>{plate.warning}</p>
          <button
            type="button"
            className="walk-cta js-plate-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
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
        </div>
      ) : (
        <h3>{plate.title}</h3>
      )}
      {(open || !plate.warning) && <ExhibitPrint plate={plate} />}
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
