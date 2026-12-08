import { notFound } from "next/navigation";
import { ExhibitPrint } from "@/components/ExhibitPrint";
import { exhibits } from "@/lib/interpretation";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
};
export const metadata = {
  title: "Photographic exhibit",
  robots: { index: false },
};

export default async function Photograph({ params, searchParams }: Props) {
  const { id } = await params;
  const plate = exhibits.find((item) => item.id === id);
  if (!plate) notFound();
  const revealed = (await searchParams).view === "yes";
  const back = "/museum/" + plate.caseId + "#" + plate.id;
  return (
    <article className="reading-gallery">
      <a href={back} className="jump">
        ← Return to the story
      </a>
      <h1>{plate.title}</h1>
      <p>{plate.warning}</p>
      {revealed ? (
        <>
          <a href={back} className="inline-route">
            Hide photograph
          </a>
          <ExhibitPrint plate={plate} />
          <p>{plate.context}</p>
        </>
      ) : (
        <form>
          <button name="view" value="yes" className="walk-cta">
            Reveal photograph
          </button>
        </form>
      )}
    </article>
  );
}
