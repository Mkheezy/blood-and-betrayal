import { Heading, RecordRow } from "@/components/Shared";
import { FilmPlate, Mandela } from "@/components/Exhibits";
import { records } from "@/lib/model";
export const metadata = { title: "Historical archive" };
export default function Page() {
  return (
    <>
      <section className="page">
        <Heading kicker="Archive A" title="Before democracy">
          Photographs and records of legislation, resistance, detention and the
          transition to democracy.
        </Heading>
        <div
          className="contact-reel"
          tabIndex={0}
          aria-label="Historical photographic exhibition"
        >
          {["women", "pass", "market", "removal", "funeral", "prison"].map(
            (id) => (
              <FilmPlate id={id} key={id} />
            ),
          )}
        </div>
        <h2 className="subheading">Historical records</h2>
        {records
          .filter(
            (r) => r.era === "Apartheid" || ["election", "trc"].includes(r.id),
          )
          .map((r) => (
            <RecordRow key={r.id} r={r} />
          ))}
      </section>
      <Mandela />
    </>
  );
}
