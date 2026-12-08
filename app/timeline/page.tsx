import { Heading, RecordRow } from "@/components/Shared";
import { records } from "@/lib/model";
export const metadata = { title: "Timeline" };
export default function Page() {
  const dated = records
    .filter((r) => /\d{4}/.test(r.date))
    .sort(
      (a, b) =>
        Number(a.date.match(/\d{4}/)![0]) - Number(b.date.match(/\d{4}/)![0]),
    );
  return (
    <section className="page">
      <Heading kicker="Historical chronology" title="Timeline">
        Read events by their historical date and the administration in office.
        The 2024 Government of National Unity appears as a distinct milestone.
      </Heading>
      {dated.map((r) => (
        <RecordRow key={r.id} r={r} />
      ))}
    </section>
  );
}
