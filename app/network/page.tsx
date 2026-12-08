import { Network } from "@/components/Network";
import { Heading } from "@/components/Shared";
export const metadata = { title: "Institutional network" };
export default function Page() {
  return (
    <section className="page">
      <Heading
        kicker="Relationships in the record"
        title="Institutional network"
      >
        Select a case and inspect the institution or administration named in its
        sources. Legal findings are recorded separately in each investigation.
      </Heading>
      <Network />
    </section>
  );
}
