import Text from "@/content/methodology.mdx";
import { Heading } from "@/components/Shared";
import { stages } from "@/lib/model";
export const metadata = { title: "Editorial methodology" };
export default function Page() {
  return (
    <section className="page article">
      <Heading kicker="Editorial standards" title="Methodology">
        How evidence enters the archive and how a record can change.
      </Heading>
      <Text />
      <h2>Editorial states</h2>
      <ol>
        {stages.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}
