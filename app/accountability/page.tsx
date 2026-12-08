import { Heading, Label, Source } from "@/components/Shared";
import { Clock } from "@/components/Clock";
import { proceedings, caseById } from "@/lib/model";
export const metadata = { title: "Accountability clocks" };
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="The public record" title="Accountability clocks">
        Elapsed time measures a named interval. Each entry identifies its source
        and the legal stage it records.
      </Heading>
      {["esidimeni", "deokaran", "marikana", "andries-tatane"].map((id) => (
        <section className="case-section" key={id}>
          <Label>{caseById(id)!.institution}</Label>
          <h2>
            <a href={"/cases/" + id}>{caseById(id)!.title} ↗</a>
          </h2>
          {id === "esidimeni" && (
            <Clock
              start="2024-07-10"
              label="Time since the High Court inquest finding. Later proceedings are listed below."
            />
          )}
          {id === "deokaran" && (
            <Clock
              start="2021-08-23"
              end="2023-08-22"
              label="Time between Deokaran’s death and the sentencing of six defendants."
            />
          )}
          {id === "marikana" && (
            <Clock
              start="2012-08-16"
              end="2015-06-25"
              label="Time between the 16 August shootings and public release of the commission report."
            />
          )}
          {proceedings
            .filter((m) => m.caseId === id)
            .reverse()
            .map((m) => (
              <div className="timeline-item" key={m.date}>
                <div className="date">{m.date}</div>
                <article>
                  <h3>
                    {m.kind}
                    {m.hold ? " · source check pending" : ""}
                  </h3>
                  <p>{m.text}</p>
                  <Source url={m.url}>{m.source}</Source>
                </article>
              </div>
            ))}
        </section>
      ))}
    </section>
  );
}
