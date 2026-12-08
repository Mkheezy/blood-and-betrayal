import { Heading } from "@/components/Shared";
import { FilterCatalogue } from "@/components/FilterCatalogue";
import { publishedCases } from "@/lib/published";
export const metadata = { title: "Evidence room" };
export default async function Page() {
  return (
    <section className="page">
      <Heading kicker="Sources and provenance" title="Evidence room">
        Open a photograph, inspect an annotated case record or search the
        constitutional text.
      </Heading>
      <FilterCatalogue mode="evidence" entries={await publishedCases()} />
    </section>
  );
}
