import { VirtualTour } from "@/components/VirtualTour";
import { RoomTranscript } from "@/components/RoomLabel";
import { museumFloors } from "@/lib/museum-floors";

export default function Museum() {
  return (
    <>
      <VirtualTour
        floors={museumFloors}
        inbox={Boolean(
          process.env.SUPABASE_SERVICE_ROLE_KEY &&
            process.env.SUBMISSION_HASH_KEY &&
            process.env.NEXT_PUBLIC_SUPABASE_URL,
        )}
      />
      <RoomTranscript floors={museumFloors} />
    </>
  );
}
