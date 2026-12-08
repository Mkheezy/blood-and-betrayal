import { Heading, Source } from "@/components/Shared";
import { Rights } from "@/components/Exhibits";
const resources = [
  [
    "Parliament",
    "Petitions, public hearings and submissions on proposed legislation.",
    "https://www.parliament.gov.za/",
  ],
  [
    "Public Protector",
    "Complaints about improper conduct in state affairs.",
    "https://www.pprotect.org/",
  ],
  [
    "Independent Police Investigative Directorate",
    "Complaints about police conduct within IPID’s mandate.",
    "https://www.ipid.gov.za/",
  ],
  [
    "National Prosecuting Authority",
    "Public information on criminal prosecution.",
    "https://www.npa.gov.za/",
  ],
  [
    "Special Investigating Unit",
    "Report suspected corruption or maladministration within the SIU’s remit.",
    "https://www.siu.org.za/",
  ],
  [
    "South African Human Rights Commission",
    "Human rights complaints and monitoring.",
    "https://www.sahrc.org.za/",
  ],
  [
    "Information Regulator",
    "PAIA guidance, access-to-information requests and complaints.",
    "https://inforegulator.org.za/",
  ],
  [
    "SECTION27",
    "Public-interest legal resources on health and basic education.",
    "https://section27.org.za/",
  ],
];
export const metadata = { title: "Your rights" };
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="Civic reading room" title="Your rights">
        Read the constitutional framework and find lawful avenues for
        participation, information and independent oversight.
      </Heading>
      <Rights />
      <a href="/evidence/bill-of-rights" className="inline-route">
        Read the full Bill of Rights →
      </a>
      <h2 className="subheading">Public resources</h2>
      {resources.map(([t, d, u]) => (
        <article className="resource" key={u}>
          <h2>{t}</h2>
          <p>{d}</p>
          <Source url={u}>Visit institution</Source>
        </article>
      ))}
    </section>
  );
}
