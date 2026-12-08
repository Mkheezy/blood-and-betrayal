import { Heading } from "@/components/Shared";
import { Comparison } from "@/components/Comparison";
export const metadata = { title: "Then & now" };
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="Historical exhibition" title="Then & now">
        Sharpeville and Marikana. Two protests, two political orders. Read the
        laws, institutions and findings alongside one another.
      </Heading>
      <Comparison />
    </section>
  );
}
