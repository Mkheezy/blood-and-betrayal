import { Heading } from "@/components/Shared";
import { Geography } from "@/components/Geography";
import "maplibre-gl/dist/maplibre-gl.css";
export const metadata = { title: "Map of South Africa" };
export default function Page() {
  return (
    <section className="page">
      <Heading kicker="Geographic exhibition" title="Map of South Africa">
        Discover records through their public geographic context. Markers locate
        towns and municipalities.
      </Heading>
      <Geography />
    </section>
  );
}
