"use client";
import { useState } from "react";
import { caseById, photos, type CaseRecord } from "@/lib/model";
import { comparisonSubjects, legalRecord } from "@/lib/comparison";
import { PhotoImage, Source } from "./Shared";
export function Comparison() {
  const [subject, setSubject] = useState(0),
    [split, setSplit] = useState(50);
  const [, a, b, x, y] = comparisonSubjects[subject];
  const pair = [caseById(a)!, caseById(b)!];
  function plate(r: CaseRecord) {
    return r.photo ? (
      <>
        <PhotoImage id={r.photo} />
        <a className="image-credit" href={"/evidence/photo-" + r.photo}>
          {photos[r.photo].caption} · {photos[r.photo].credit}
        </a>
      </>
    ) : (
      <span className="unavailable">Photograph awaiting verification</span>
    );
  }
  return (
    <>
      <label className="topic">
        Comparison subject
        <select value={subject} onChange={(e) => setSubject(+e.target.value)}>
          {comparisonSubjects.map(([n], i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div
        className="compare-visual"
        style={{ "--split": split + "%" } as React.CSSProperties}
      >
        {pair.map((r, i) => (
          <div className="compare-image" key={r.id}>
            {plate(r)}
            <strong>{i ? "Now" : "Then"}</strong>
          </div>
        ))}
        <div className="handle" aria-hidden="true" />
        <input
          type="range"
          min="10"
          max="90"
          value={split}
          onChange={(e) => setSplit(+e.target.value)}
          aria-label="Adjust comparison divider"
        />
      </div>
      <div className="compare-info" key={subject}>
        {pair.map((r, i) => (
          <article key={r.id}>
            <div className="compare-mobile">{plate(r)}</div>
            <span className="eyebrow">{r.era} archive</span>
            <p className="date">{r.date}</p>
            <h2>{r.title}</h2>
            <p>{r.body}</p>
            <h3>Law and institutional context</h3>
            <p>{i ? y : x}</p>
            <h3>Legal record</h3>
            <p>
              {legalRecord[r.id] ||
                "A case-specific judicial finding is awaiting verification in this collection."}
            </p>
            <dl>
              <dt>Institution</dt>
              <dd>{r.institution}</dd>
              <dt>Administration</dt>
              <dd>{r.administration}</dd>
            </dl>
            <Source url={r.url}>{r.source}</Source>
            <div>
              <a className="inline-route" href={"/cases/" + r.id}>
                Enter case exhibition →
              </a>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
