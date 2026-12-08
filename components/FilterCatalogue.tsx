"use client";
import { useState } from "react";
import {
  records,
  people,
  photos,
  caseById,
  type CaseRecord,
} from "@/lib/model";
import { Icon, RecordRow, PhotoImage } from "./Shared";
import { NameWall } from "./Exhibits";
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (s: string) => void;
}) {
  return (
    <label className="select-label">
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">All</option>
        {[...new Set(options)].sort().map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
export function FilterCatalogue({
  mode,
  era = "",
  entries = records,
  members = people,
}: {
  mode: "archive" | "memorial" | "evidence";
  era?: string;
  entries?: CaseRecord[];
  members?: typeof people;
}) {
  const [q, query] = useState(""),
    [period, setEra] = useState(era),
    [inst, setInst] = useState(""),
    [caseTitle, setCase] = useState(""),
    [province, setProvince] = useState(""),
    [year, setYear] = useState(""),
    [kind, setKind] = useState("");
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const rs = entries.filter(
    (r) =>
      match(
        [
          r.title,
          r.source,
          r.body,
          r.institution,
          r.category,
          r.date,
          r.administration,
        ].join(" "),
      ) &&
      (!period || r.era === period) &&
      (!inst || r.institution === inst),
  );
  const ps = members.filter(
    (p) =>
      match(p.name) &&
      (!caseTitle ||
        (entries.find((r) => r.id === p.caseId)?.title || p.caseId) ===
          caseTitle) &&
      (!province || p.province === province) &&
      (!year || p.year === year),
  );
  const images = Object.values(photos).filter((p) =>
    match(p.caption + " " + p.credit),
  );
  const constitutionMatch = match("Bill of Rights Constitution statutory text");
  const count =
    mode === "memorial"
      ? ps.length
      : mode === "evidence"
        ? (kind === "Photographs" ? 0 : rs.length + Number(constitutionMatch)) +
          (kind === "Documents" ? 0 : images.length)
        : rs.length;
  return (
    <>
      <div className="filters" id="search">
        <label className="searchbox">
          <Icon name="search" />
          <input
            type="search"
            aria-label={"Search " + mode}
            placeholder={
              mode === "memorial" ? "Search names" : "Search the " + mode
            }
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </label>
        {mode === "archive" && (
          <>
            <Select
              label="Era"
              value={period}
              options={["Apartheid", "Democratic"]}
              onChange={setEra}
            />
            <Select
              label="Institution"
              value={inst}
              options={entries.map((r) => r.institution)}
              onChange={setInst}
            />
          </>
        )}
        {mode === "memorial" && (
          <>
            <Select
              label="Case"
              value={caseTitle}
              options={members.map(
                (p) =>
                  entries.find((r) => r.id === p.caseId)?.title || p.caseId,
              )}
              onChange={setCase}
            />
            <Select
              label="Year"
              value={year}
              options={members.map((p) => p.year).filter(Boolean)}
              onChange={setYear}
            />
            <Select
              label="Province"
              value={province}
              options={members.map((p) => p.province)}
              onChange={setProvince}
            />
          </>
        )}
        {mode === "evidence" && (
          <Select
            label="Material"
            value={kind}
            options={["Photographs", "Documents"]}
            onChange={setKind}
          />
        )}
      </div>
      <p className="result-count" role="status">
        {count}{" "}
        {mode === "memorial"
          ? count === 1
            ? "name"
            : "names"
          : count === 1
            ? "record"
            : "records"}
      </p>
      {mode === "archive" && rs.map((r) => <RecordRow key={r.id} r={r} />)}
      {mode === "memorial" && <NameWall members={ps} />}
      {mode === "evidence" && (
        <>
          {kind !== "Photographs" && (
            <>
              {constitutionMatch && (
                <a className="source-row" href="/evidence/bill-of-rights">
                  <span>
                    <small>Statutory text</small>
                    <strong>The Bill of Rights</strong>
                  </span>
                  <Icon name="arrow" />
                </a>
              )}
              {rs.map((r) => (
                <a className="source-row" href={"/evidence/" + r.id} key={r.id}>
                  <span>
                    <small>{r.source}</small>
                    <strong>{r.title}</strong>
                  </span>
                  <Icon name="arrow" />
                </a>
              ))}
            </>
          )}
          {kind !== "Documents" && (
            <div className="evidence-photos">
              {images.map((p) => (
                <a href={"/evidence/photo-" + p.id} key={p.id}>
                  <PhotoImage id={p.id} />
                  <strong>{p.caption}</strong>
                  <small>
                    {p.credit} · {p.license}
                  </small>
                </a>
              ))}
            </div>
          )}
        </>
      )}
      {count === 0 && (
        <p className="empty">
          No matching records.{" "}
          <button
            className="inline-link"
            onClick={() => {
              query("");
              setEra("");
              setInst("");
              setCase("");
              setProvince("");
              setYear("");
              setKind("");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </>
  );
}
