import { Heading } from "@/components/Shared";
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="Archive index" title="Record unavailable">
        This address does not identify a published exhibition record.
      </Heading>
      <a href="/archive" className="primary">
        Return to the archive
      </a>
    </section>
  );
}
