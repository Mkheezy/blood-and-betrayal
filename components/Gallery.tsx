"use client";
import { useRef } from "react";
import { FilmPlate } from "./Exhibits";
import { Icon } from "./Shared";
export function Gallery({ ids }: { ids: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(n: number) {
    const el = ref.current;
    if (el)
      el.scrollBy({
        left:
          n *
            (el.firstElementChild?.getBoundingClientRect().width ||
              el.clientWidth) +
          n * 16,
        behavior:
          document.documentElement.dataset.motion === "off"
            ? "instant"
            : "smooth",
      });
  }
  return (
    <>
      <div
        className="contact-reel"
        ref={ref}
        tabIndex={0}
        aria-label="Horizontal photographic exhibition"
      >
        {ids.map((id) => (
          <FilmPlate id={id} key={id} />
        ))}
      </div>
      <div className="reel-buttons">
        <button onClick={() => move(-1)} aria-label="Previous photograph">
          ←
        </button>
        <button onClick={() => move(1)} aria-label="Next photograph">
          →
        </button>
      </div>
    </>
  );
}
