import type { exhibits } from "@/lib/interpretation";

export type ExhibitPlate = (typeof exhibits)[number];

export function ExhibitPrint({ plate }: { plate: ExhibitPlate }) {
  return (
    <figure className="collection-original">
      <img
        loading={plate.warning ? "eager" : "lazy"}
        src={"/collection/" + plate.id + ".jpg"}
        alt={plate.caption}
      />
      <figcaption>
        {plate.caption}
        <small>
          {plate.date} · {plate.credit} · {plate.license}
        </small>
      </figcaption>
    </figure>
  );
}
