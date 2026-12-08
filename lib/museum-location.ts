import type { FloorNumber, MuseumFloorData } from "./museum-floors";

export function entranceFragment(number: FloorNumber) {
  return number === 1 ? "entrance" : "floor/" + number;
}

export function readMuseumLocation(hash: string, floors: MuseumFloorData[]) {
  const [kind, target] = hash.replace(/^#/, "").split("/");
  if (kind === "floor") {
    return {
      floor: floors.find((f) => String(f.number) === target) || floors[0],
      room: null,
    };
  }
  const id = kind === "room" ? target : kind;
  const floor =
    floors.find((f) => f.rooms.some((r) => r.id === id)) || floors[0];
  return {
    floor,
    room: kind === "room" ? floor.rooms.find((r) => r.id === id) || null : null,
  };
}
