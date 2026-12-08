import { publishedCases, publishedPeople } from "@/lib/published";
import { Heading } from "@/components/Shared";
import { FilterCatalogue } from "@/components/FilterCatalogue";
export const metadata = { title: "The wall of names" };
export default async function Page() {
  return (
    <section className="page memorial">
      <Heading kicker="Memorial" title="The wall of names">
        Every name opens an individual life. Search the memorial by name, year,
        case or present-day province.
      </Heading>
      <FilterCatalogue
        mode="memorial"
        members={await publishedPeople()}
        entries={await publishedCases()}
      />
    </section>
  );
}
