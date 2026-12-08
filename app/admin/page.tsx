import { Heading } from "@/components/Shared";
import { EditorialDesk } from "@/components/EditorialDesk";
export const metadata = {
  title: "Editorial desk",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="Staff workspace" title="Editorial desk">
        Manage evidence, review permissions and publish source-backed revisions.
      </Heading>
      <EditorialDesk />
    </section>
  );
}
