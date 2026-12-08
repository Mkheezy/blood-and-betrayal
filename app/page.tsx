import { VirtualTour } from "@/components/VirtualTour";
import { tourWorks } from "@/lib/tour";

export default function Museum() {
  return (
    <VirtualTour
      works={tourWorks}
      inbox={Boolean(
        process.env.SUPABASE_SERVICE_ROLE_KEY &&
          process.env.SUBMISSION_HASH_KEY &&
          process.env.NEXT_PUBLIC_SUPABASE_URL,
      )}
    />
  );
}
