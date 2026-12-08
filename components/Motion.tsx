"use client";
import { useEffect } from "react";
export function ExhibitMotion() {
  useEffect(() => {
    let dispose = () => {};
    let generation = 0;
    async function setup() {
      const version = ++generation;
      dispose();
      dispose = () => {};
      if (
        document.documentElement.dataset.motion === "off" ||
        document.documentElement.dataset.data === "low" ||
        matchMedia("(prefers-reduced-motion:reduce)").matches
      )
        return;
      const [{ gsap }, { ScrollTrigger }, { animate }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("motion"),
      ]);
      if (version !== generation) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        gsap.utils
          .toArray<HTMLElement>("[data-reveal]")
          .forEach((el) =>
            gsap.fromTo(
              el,
              { y: 22, opacity: 0.5 },
              {
                y: 0,
                opacity: 1,
                duration: 0.75,
                ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 97%", once: true },
              },
            ),
          );
        gsap.utils
          .toArray<HTMLElement>("[data-parallax]")
          .forEach((el) =>
            gsap.fromTo(
              el,
              { yPercent: -2 },
              {
                yPercent: 2,
                ease: "none",
                scrollTrigger: {
                  trigger: el.parentElement,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.5,
                },
              },
            ),
          );
        const bar = document.querySelector("[data-reading]");
        if (bar)
          gsap.fromTo(
            bar,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: { start: 0, end: "max", scrub: true },
            },
          );
      });
      const animations = Array.from(
        document.querySelectorAll<HTMLElement>("[data-enter]"),
      ).map((el, i) =>
        animate(
          el,
          {
            opacity: [0.1, 1],
            transform: ["translateY(10px)", "translateY(0)"],
          },
          { duration: 0.65, delay: i * 0.08 },
        ),
      );
      dispose = () => {
        ctx.revert();
        animations.forEach((a) => a.stop());
      };
    }
    const media = matchMedia("(prefers-reduced-motion:reduce)");
    setup();
    media.addEventListener("change", setup);
    window.addEventListener("exhibit-preferences", setup);
    return () => {
      generation++;
      dispose();
      media.removeEventListener("change", setup);
      window.removeEventListener("exhibit-preferences", setup);
    };
  }, []);
  return null;
}
