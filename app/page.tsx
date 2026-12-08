import { VirtualTour } from "@/components/VirtualTour";
import { RoomTranscript } from "@/components/RoomLabel";
import { tourWorks } from "@/lib/tour";
import { topicRooms } from "@/lib/topic-rooms";

export default function Museum() {
  return (
    <>
      <VirtualTour
        works={tourWorks}
        rooms={topicRooms}
        inbox={Boolean(
          process.env.SUPABASE_SERVICE_ROLE_KEY &&
            process.env.SUBMISSION_HASH_KEY &&
            process.env.NEXT_PUBLIC_SUPABASE_URL,
        )}
      />
      <RoomTranscript rooms={topicRooms} />
    </>
  );
}
