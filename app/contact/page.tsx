import { Heading } from "@/components/Shared";
export const metadata = { title: "Contact the archive" };
export default function Page() {
  return (
    <article className="page article">
      <Heading kicker="Editorial correspondence" title="Contact">
        Use the review form to identify a record and explain what needs
        attention.
      </Heading>
      <h2>Families and rights holders</h2>
      <p>
        Include the image caption or record identifier with an image review
        request. The editorial team can assess consent, attribution, privacy and
        removal.
      </p>
      <h2>Sources and right of reply</h2>
      <p>
        Identify the passage and the original public document. Submissions enter
        a private review queue when the editorial inbox is active.
      </p>
      <a className="primary" href="/corrections">
        Open the review form →
      </a>
    </article>
  );
}
