import { records } from "@/lib/model";
import { Heading } from "@/components/Shared";
export const metadata = { title: "Museum reading room" };
export default function Page() {
  return (
    <div className="page">
      <a className="jump" href="/#public-record">
        ← Return to the gallery
      </a>
      <Heading kicker="The museum" title="Reading room">
        A short account, the relevant institutions and the sources for every
        case in the collection.
      </Heading>
      <div className="reading-index">
        {records.map((r) => (
          <a href={"/museum/" + r.id} key={r.id}>
            <small>{r.date}</small>
            <strong>{r.title}</strong>
            <span>→</span>
          </a>
        ))}
      </div>
    </div>
  );
}
