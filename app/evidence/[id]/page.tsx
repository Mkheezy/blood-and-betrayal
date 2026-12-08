import { SensitivePlate } from "@/components/SensitivePlate";
import { notFound } from "next/navigation";
import { records, photos, citations, constitution } from "@/lib/model";
import { publishedCases } from "@/lib/published";
import { Heading, Source } from "@/components/Shared";
import { Reader } from "@/components/Reader";
import bill from "@/lib/bill-of-rights.json";
import checks from "@/docs/source-checks.json";
export function generateStaticParams() {
  return [
    ...records.map((r) => ({ id: r.id })),
    ...Object.keys(photos).map((k) => ({ id: "photo-" + k })),
    { id: "bill-of-rights" },
  ];
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = id.startsWith("photo-") ? photos[id.slice(6)] : null;
  if (p)
    return (
      <section className="page">
        <a className="jump" href="/evidence">
          ← Evidence room
        </a>
        <Heading
          kicker={
            p.id === "koppie" ? "Commemorative artwork" : "Photographic record"
          }
          title="The full frame"
        >
          {p.caption}
        </Heading>
        <figure className="plate">
          <SensitivePlate src={"/media/" + p.id + ".webp"} alt={p.caption} />
          <figcaption>
            {p.caption}
            <small>{p.credit}</small>
          </figcaption>
        </figure>
        <dl>
          <dt>Photographer / archive credit</dt>
          <dd>{p.credit}</dd>
          <dt>Usage licence</dt>
          <dd>
            <Source url={p.terms}>{p.license}</Source>
          </dd>
          <dt>Presentation</dt>
          <dd>
            The exhibition uses resized WebP copies and cropped thumbnails. This
            view preserves the full photographic frame.
          </dd>
          <dt>Classification</dt>
          <dd>
            {p.id === "koppie"
              ? "Reproduction of a commemorative artwork"
              : "Non-graphic documentary photograph"}
          </dd>
        </dl>
        <Source url={p.source}>
          Original file, rights and archival metadata
        </Source>
        <p>
          <a
            className="inline-route"
            href={"/corrections?record=photo-" + p.id}
          >
            Request image review or removal
          </a>
        </p>
      </section>
    );
  const isBill = id === "bill-of-rights",
    r = (await publishedCases()).find((c) => c.id === id);
  if (!r && !isBill) notFound();
  const url = isBill ? constitution : r!.url,
    check = checks.find((s) => s.url === url);
  return (
    <section className="page">
      <a className="jump" href="/evidence">
        ← Evidence room
      </a>
      <Heading
        kicker={
          isBill
            ? "Primary source · statutory text"
            : "Annotated catalogue record"
        }
        title={isBill ? "The Bill of Rights" : r!.title}
      >
        {isBill
          ? "Chapter 2 of the Constitution of the Republic of South Africa, 1996. Text extracted from the Department of Justice edition."
          : "Read each attributed claim and open the original publication for its full context."}
      </Heading>
      <div className="mini-nav">
        <Source url={url}>
          {isBill ? "Original Department of Justice PDF" : r!.source}
        </Source>
        {isBill ? (
          <a href="/bill-of-rights.txt" download>
            Download extracted text ↓
          </a>
        ) : (
          <a href={"/cases/" + id}>Case exhibition →</a>
        )}
      </div>
      <Reader
        title={
          isBill ? "Constitution · Chapter 2" : "Editorial notes · " + r!.source
        }
        pages={isBill ? bill : citations(r!).map((c) => c.text)}
      />
      <dl>
        <dt>Event date</dt>
        <dd>{isBill ? "Adopted 1996" : r!.date}</dd>
        <dt>Publication</dt>
        <dd>
          {isBill
            ? "Constitution of the Republic of South Africa, 1996"
            : "See publication metadata in the original source."}
        </dd>
        <dt>Retrieval record</dt>
        <dd>
          {isBill
            ? "7 December 2026"
            : check?.http === "200"
              ? "8 December 2026"
              : "Original source linked. Automatic retrieval incomplete."}
        </dd>
      </dl>
    </section>
  );
}
