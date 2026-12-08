import { Heading } from "@/components/Shared";
import { Mandela } from "@/components/Exhibits";
export const metadata = { title: "About the exhibition" };
export default function Page() {
  return (
    <>
      <article className="page article">
        <Heading
          kicker="Independent South African archive"
          title="The human cost of power"
        >
          Money can be recovered. Lives cannot.
        </Heading>
        <p>
          Blood &amp; Betrayal begins with individual lives, then follows the
          evidence through institutions, inquiries and courts. Two connected
          collections preserve the historical distinction between apartheid and
          democratic South Africa.
        </p>
        <h2>The exhibition</h2>
        <p>
          Enter through a photograph, a name, a place or a document. Each route
          leads back to its sources. The archive applies the same editorial
          standards across political administrations.
        </p>
        <div className="mini-nav">
          <a href="/methodology">Read the methodology</a>
          <a href="/history">Explore the historical archive</a>
          <a href="/contact">Contact the archive</a>
        </div>
      </article>
      <Mandela />
    </>
  );
}
