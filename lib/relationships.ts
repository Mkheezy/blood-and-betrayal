import { caseById, originals, type CaseRecord, proceedings } from "./model";
export type Connection = {
  id: string;
  name: string;
  kind: string;
  relation: string;
  date: string;
  description: string;
  source: string;
  url: string;
  context: string;
};
export function connections(r: CaseRecord): Connection[] {
  const base = {
    date: r.date,
    description: r.body,
    source: r.source,
    url: r.url,
    context: r.category,
  };
  const rows: Connection[] = [
    {
      ...base,
      id: "institution",
      name: r.institution,
      kind: "Institution",
      relation: "Institutional context",
    },
    {
      ...base,
      id: "administration",
      name: r.administration,
      kind: "Administration",
      relation: "During tenure",
    },
  ];
  if (r.id === "marikana")
    rows.push(
      {
        ...base,
        id: "commission",
        name: "Marikana Commission of Inquiry",
        kind: "Commission",
        relation: "Examined events",
        date: "2012–2015",
        description:
          "The commission investigated the events of August 2012 and published recommendations.",
      },
      {
        ...base,
        id: "company",
        name: "Lonmin",
        kind: "Private company",
        relation: "Employer at mine",
        description:
          "The platinum mine was operated by Lonmin. The commission’s terms of reference included the company’s conduct.",
      },
    );
  if (r.id === "esidimeni")
    rows.push(
      {
        ...base,
        id: "court",
        name: "Gauteng High Court",
        kind: "Court",
        relation: "Inquest finding",
        date: "10 July 2024",
        description: proceedings.find(
          (p) => p.caseId === r.id && p.kind === "Inquest finding",
        )!.text,
      },
      {
        ...base,
        id: "decision",
        name: "End of care contract",
        kind: "Documented decision",
        relation: "Transfer decision",
        date: "2015–2016",
        description:
          "The provincial decision to terminate the contract preceded the transfer of mental healthcare users.",
      },
    );
  if (r.id === "deokaran")
    rows.push(
      {
        ...base,
        id: "official",
        name: "Babita Deokaran",
        kind: "Public official",
        relation: "Finance official",
        description:
          "Deokaran worked in provincial health finance. This relationship identifies her public role.",
      },
      {
        ...base,
        id: "court",
        name: "Criminal proceedings",
        kind: "Court record",
        relation: "Sentencing",
        date: "22 August 2023",
        description: "Six men were sentenced after guilty pleas.",
      },
    );
  return rows;
}
