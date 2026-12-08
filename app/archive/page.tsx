import { Heading, RecordRow } from "@/components/Shared";
import { FilterCatalogue } from "@/components/FilterCatalogue";
import { publishedCases, searchPublishedCases } from "@/lib/published";
export const metadata = { title: "The archive" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ era?: string; q?: string }>;
}) {
  const q = await searchParams;
  const terms = q.q?.trim().slice(0, 200);
  const results = terms ? await searchPublishedCases(terms) : null;
  return (
    <section className="page">
      <Heading kicker="Collection index" title="The archive">
        Explore the record by era, institution or subject. Each entry opens an
        individual documentary.
      </Heading>
      <noscript>
        <form action="/archive">
          <label>
            Search the archive{" "}
            <input
              name="q"
              type="search"
              defaultValue={terms}
              maxLength={200}
            />
          </label>
          <button type="submit">Search</button>
        </form>
      </noscript>
      {results ? (
        <>
          <p className="result-count">
            {results.length} results for “{terms}”
          </p>
          {results.map((r) => (
            <RecordRow r={r} key={r.id} />
          ))}
          <a className="inline-route" href="/archive">
            Show the full archive
          </a>
        </>
      ) : (
        <FilterCatalogue
          mode="archive"
          entries={await publishedCases()}
          era={["Democratic", "Apartheid"].includes(q.era || "") ? q.era : ""}
        />
      )}
    </section>
  );
}
