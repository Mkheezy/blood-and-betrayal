import { notFound } from "next/navigation";
import { CaseReading } from "@/components/CaseReading";
import { records, caseById } from "@/lib/model";
import { galleryRoomFor } from "@/lib/interpretation";
export const generateStaticParams = () => records.map((r) => ({ slug: r.id }));
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: caseById((await params).slug)?.title + " · Museum reading" };
}
export default async function Exhibit({ params }: Props) {
  const { slug } = await params,
    r = caseById(slug);
  if (!r) notFound();
  return (
    <div className="reading-gallery">
      <a className="jump" href={"/#" + galleryRoomFor(slug)}>
        ← Return to the gallery
      </a>
      <h1>{r.title}</h1>
      <CaseReading id={slug} />
      <a className="inline-route" href="/museum">
        All case readings →
      </a>
    </div>
  );
}
