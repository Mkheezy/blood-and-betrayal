import { Heading } from "@/components/Shared";
import { CorrectionForm } from "@/components/CorrectionForm";
export const metadata = { title: "Corrections and image review" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ record?: string }>;
}) {
  const { record } = await searchParams;
  return (
    <section className="page">
      <Heading kicker="Editorial correspondence" title="Corrections">
        Request a correction, an image review or a right of reply. The editorial
        team reviews sources before publishing changes.
      </Heading>
      <CorrectionForm
        record={record}
        connected={
          !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
          !!process.env.SUBMISSION_HASH_KEY &&
          !!process.env.NEXT_PUBLIC_SUPABASE_URL
        }
      />
    </section>
  );
}
