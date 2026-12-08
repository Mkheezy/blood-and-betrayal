"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TourWork } from "@/lib/tour";
import type { mountTourSpace } from "@/lib/tour-space";
import { TourViewpoint } from "./TourViewpoint";
import { TourReading } from "./TourReading";

type Panel = "map" | "guide" | number | null;
type Engine = ReturnType<typeof mountTourSpace>;
const limit = (value: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(value, hi));
const num = (n: number) => String(n).padStart(2, "0");
const aliases: Record<string, string> = {
  after: "marikana",
  "life-esidimeni": "esidimeni",
  "babita-deokaran": "deokaran",
  feesmustfall: "fees-must-fall",
  opening: "entrance",
  before: "entrance",
};
const shape = {
  map: (
    <>
      <path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15" />
    </>
  ),
  expand: <path d="M3 9V3h6m6 0h6v6M3 15v6h6m12-6v6h-6" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  left: <path d="m13 6-6 6 6 6M7 12h13" />,
  right: <path d="m12 6 6 6-6 6M18 12H5" />,
  inspect: (
    <>
      <path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 12h8m-4-4v8" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.6 2.6 0 1 1 3.7 2.4c-1 .5-1.2 1.2-1.2 2.3m0 2.4v.2" />
    </>
  ),
  grid: (
    <>
      <path d="M3 4h7v6H3zm11 0h7v6h-7zM3 14h7v6H3zm11 0h7v6h-7z" />
    </>
  ),
  look: (
    <>
      <path d="m1.5 12 2.6-2.6c4.4-4.4 11.4-4.4 15.8 0l2.6 2.6-2.6 2.6c-4.4 4.4-11.4 4.4-15.8 0z" />
      <circle cx="12" cy="12" r="2.9" />
    </>
  ),
};
function Glyph({
  kind,
  size = 18,
}: {
  kind: keyof typeof shape;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape[kind]}
    </svg>
  );
}
function getStop(works: TourWork[]) {
  let hash = location.hash.slice(1);
  hash = aliases[hash] || hash;
  return works.findIndex((w) => w.id === hash) + 1;
}
export function VirtualTour({
  works,
  inbox = false,
}: {
  works: TourWork[];
  inbox?: boolean;
}) {
  const [stop, setStop] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [mode, setMode] = useState<"pending" | "walk" | "still">("pending");
  const [still, setStill] = useState(false);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [walked, setWalked] = useState(false);
  const frame = useRef(0),
    lens = useRef({ p: 0, to: 0, yaw: 0, pitch: 0, side: 0 });
  const current = useRef(0),
    modeRef = useRef(mode),
    pane = useRef<Panel>(null);
  const world = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    marker = useRef<HTMLButtonElement>(null),
    scene = useRef<Engine | null>(null);
  const modal = useRef<HTMLDialogElement>(null),
    returnFocus = useRef<HTMLElement | null>(null);
  const reduced = useRef(false);
  const held = useRef(new Set<string>());
  const touch = useRef<{ x: number; y: number; id: number } | null>(null);
  const wake = useRef<() => void>(() => {});
  const active = works[Math.max(0, stop - 1)];
  const activeId = stop ? active.id : "entrance";

  const commitStop = useCallback(
    (index: number, updateUrl = true) => {
      if (current.current === index) return;
      current.current = index;
      setStop(index);
      if (index) setWalked(true);
      if (updateUrl)
        history.replaceState(
          history.state,
          "",
          "#" + (index ? works[index - 1].id : "entrance"),
        );
    },
    [works],
  );
  const go = useCallback(
    (position: number, instant = false) => {
      const l = lens.current;
      l.to = limit(position, 0, works.length);
      l.yaw = 0;
      l.pitch = 0;
      l.side = 0;
      if (instant || reduced.current || modeRef.current !== "walk") {
        l.p = l.to;
        commitStop(Math.round(l.p));
        scene.current?.move(l.p, 0, 0, 0);
      }
      wake.current();
    },
    [commitStop, works.length],
  );

  const open = useCallback((value: Exclude<Panel, null>) => {
    if (pane.current === null)
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    held.current.clear();
    lens.current.to = lens.current.p;
    pane.current = value;
    setPanel(value);
  }, []);
  const close = useCallback(() => {
    pane.current = null;
    modal.current?.close();
  }, []);
  function resume() {
    pane.current = null;
    setPanel(null);
    const el = returnFocus.current;
    if (el && el.isConnected && el.getClientRects().length)
      el.focus({ preventScroll: true });
    else stage.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (panel !== null && !modal.current?.open) modal.current?.showModal();
    if (panel !== null)
      modal.current?.querySelector(".tour-modal-body")?.scrollTo(0, 0);
  }, [panel]);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const pref = localStorage.getItem("bb-tour-motion");
      reduced.current =
        pref === "still" ||
        (pref !== "walk" &&
          (media.matches ||
            !!(navigator as Navigator & { connection?: { saveData?: boolean } })
              .connection?.saveData));
      setStill(reduced.current);
      setMode(reduced.current ? "still" : "walk");
    };
    sync();
    function hash() {
      const n = getStop(works);
      go(n, true);
      if (modal.current?.open) modal.current.close();
    }
    hash();
    const fullscreen = () => setFull(!!document.fullscreenElement);
    setCanFull(!!document.fullscreenEnabled);
    fullscreen();
    window.addEventListener("hashchange", hash);
    window.addEventListener("tour-motion", sync);
    document.addEventListener("fullscreenchange", fullscreen);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("tour-motion", sync);
      media.removeEventListener("change", sync);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [works, go]);

  useEffect(() => {
    modeRef.current = mode;
    if (mode !== "walk" || !world.current) return;
    let alive = true;
    const host = world.current;
    function lost(e: Event) {
      e.preventDefault();
      setMode("still");
    }
    function snapshot() {
      host.dataset.hotspots = JSON.stringify(
        scene.current?.getHotspots() || [],
      );
    }
    host.addEventListener("tour-snapshot", snapshot);
    host.addEventListener("webglcontextlost", lost, true);
    import("@/lib/tour-space")
      .then(({ mountTourSpace }) => {
        if (!alive) return;
        try {
          const l = lens.current;
          scene.current = mountTourSpace(host, works, {
            initial: l.p,
            onInspect: open,
            onReady: () => (host.dataset.ready = "true"),
            onPin: (x, y, visible) => {
              if (!marker.current) return;
              marker.current.style.setProperty("--pin-x", x * 100 + "%");
              marker.current.style.setProperty("--pin-y", y * 100 + "%");
              marker.current.dataset.visible = String(
                visible && x > 0.04 && x < 0.96 && y > 0.05 && y < 0.9,
              );
            },
          });
          scene.current.move(l.p, l.yaw, l.pitch, l.side);
        } catch {
          if (alive) setMode("still");
        }
      })
      .catch(() => {
        if (alive) setMode("still");
      });
    return () => {
      alive = false;
      host.removeEventListener("tour-snapshot", snapshot);
      host.removeEventListener("webglcontextlost", lost, true);
      scene.current?.dispose();
      scene.current = null;
      delete host.dataset.ready;
    };
  }, [mode, open, works]);

  useEffect(() => {
    let last = 0;
    const tick = (time: number) => {
      frame.current = 0;
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
      last = time;
      const l = lens.current,
        keys = held.current;
      if (pane.current === null) {
        if (keys.has("w") || keys.has("arrowup")) l.to += dt * 0.83;
        if (keys.has("s") || keys.has("arrowdown")) l.to -= dt * 0.83;
        if (keys.has("a")) l.side -= dt * 1.8;
        if (keys.has("d")) l.side += dt * 1.8;
        if (keys.has("arrowleft")) l.yaw += dt * 1.24;
        if (keys.has("arrowright")) l.yaw -= dt * 1.24;
        l.side = limit(l.side, -1.8, 1.8);
        l.to = limit(l.to, 0, works.length);
        const diff = l.to - l.p;
        l.p =
          reduced.current || Math.abs(diff) < 0.0006
            ? l.to
            : l.p + diff * (1 - Math.exp(-dt * 8.2));
        commitStop(Math.round(l.p));
        scene.current?.move(l.p, l.yaw, l.pitch, l.side);
        if (keys.size || Math.abs(l.p - l.to) > 0.0003)
          frame.current = requestAnimationFrame(tick);
      }
    };
    const schedule = () => {
      if (!frame.current) {
        last = performance.now() - 16;
        frame.current = requestAnimationFrame(tick);
      }
    };
    wake.current = schedule;
    function keyboard(e: KeyboardEvent) {
      if (
        (pane.current !== null && modal.current?.open) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "?" || k === "m") {
        e.preventDefault();
        open(k === "m" ? "map" : "guide");
        return;
      }
      if (
        ![
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(k)
      )
        return;
      if ((e.target as HTMLElement)?.closest("dialog[open]")) return;
      e.preventDefault();
      if (modeRef.current !== "walk") {
        if (!e.repeat && ["w", "arrowup", "s", "arrowdown"].includes(k))
          go(current.current + (k === "w" || k === "arrowup" ? 1 : -1));
        return;
      }
      if (!e.repeat && ["w", "arrowup", "s", "arrowdown"].includes(k))
        lens.current.to = limit(
          lens.current.to + (k === "w" || k === "arrowup" ? 0.14 : -0.14),
          0,
          works.length,
        );
      if (!e.repeat && (k === "arrowleft" || k === "arrowright"))
        lens.current.yaw += k === "arrowleft" ? 0.085 : -0.085;
      if (!e.repeat && (k === "a" || k === "d"))
        lens.current.side = limit(
          lens.current.side + (k === "a" ? -0.16 : 0.16),
          -1.8,
          1.8,
        );
      held.current.add(k);
      schedule();
    }
    function release(e: KeyboardEvent) {
      held.current.delete(e.key.toLowerCase());
    }
    function blur() {
      held.current.clear();
      touch.current = null;
    }
    let discreteWheel = 0,
      previousStep = 0;
    function wheel(e: WheelEvent) {
      if (pane.current !== null || e.ctrlKey) return;
      e.preventDefault();
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 17 : e.deltaMode === 2 ? innerHeight : 1);
      if (modeRef.current !== "walk") {
        discreteWheel += dy;
        if (
          Math.abs(discreteWheel) > 48 &&
          performance.now() - previousStep > 340
        ) {
          go(current.current + Math.sign(discreteWheel));
          discreteWheel = 0;
          previousStep = performance.now();
        }
      } else {
        lens.current.to = limit(
          lens.current.to + limit(dy, -600, 600) * 0.00165,
          0,
          works.length,
        );
        schedule();
      }
    }
    const el = stage.current;
    el?.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keyboard);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", blur);
    return () => {
      el?.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", blur);
      held.current.clear();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      wake.current = () => {};
    };
  }, [commitStop, go, open, works.length]);

  function fullscreen() {
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen().catch(() => {});
  }
  function motion() {
    localStorage.setItem(
      "bb-tour-motion",
      still || mode === "still" ? "walk" : "still",
    );
    window.dispatchEvent(new Event("tour-motion"));
  }
  function pointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest("button") || e.button !== 0) return;
    touch.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  }
  function pointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const t = touch.current;
    if (!t || e.pointerId !== t.id) return;
    if (!e.buttons && e.pointerType === "mouse") {
      touch.current = null;
      return;
    }
    const dx = e.clientX - t.x,
      dy = e.clientY - t.y;
    if (modeRef.current !== "walk") return;
    const l = lens.current;
    l.yaw += dx * 0.0044;
    if (e.pointerType === "touch")
      l.to = limit(l.to - dy * 0.0032, 0, works.length);
    else l.pitch = limit(l.pitch + dy * 0.003, -0.63, 0.63);
    t.x = e.clientX;
    t.y = e.clientY;
    wake.current();
  }
  function pointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    const t = touch.current;
    if (
      t &&
      t.id === e.pointerId &&
      modeRef.current !== "walk" &&
      e.pointerType === "touch" &&
      Math.abs(e.clientY - t.y) > 48
    )
      go(current.current + Math.sign(t.y - e.clientY));
    touch.current = null;
  }
  const forward = () =>
    go(Math.min(works.length, Math.round(lens.current.to) + 1));
  const inspect = () => open(Math.max(0, current.current - 1));
  return (
    <>
      <div className="virtual-tour">
        <header className="tour-header">
          <button
            className="tour-brand"
            aria-label="Return to the entrance"
            onClick={() => go(0)}
          >
            <img src="/mark.svg" alt="" />
            <span>
              BLOOD <i>&amp;</i> BETRAYAL
            </span>
          </button>
          <span className="header-rule" />
          <span className="tour-subbrand">Virtual museum</span>
          <span className="tour-header-location">
            South Africa <i>/</i> After 1994
          </span>
          <nav aria-label="Museum controls">
            <button onClick={() => open("map")} className="nav-map">
              <Glyph kind="map" /> Floor plan
            </button>
            <button onClick={() => open("guide")} aria-label="Visitor controls">
              <Glyph kind="help" />
            </button>
            {canFull && (
              <button
                className="tour-fullscreen"
                onClick={fullscreen}
                aria-label={full ? "Exit full screen" : "Enter full screen"}
              >
                <Glyph kind="expand" />
              </button>
            )}
          </nav>
        </header>
        <h1 className="tour-sr">
          Blood &amp; Betrayal. A photographic walk through South Africa after
          1994.
        </h1>
        <section
          ref={stage}
          className="tour-stage"
          role="region"
          aria-label="Museum floor"
          tabIndex={0}
          data-mode={mode}
          data-stop={activeId}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerEnd}
          onPointerCancel={() => (touch.current = null)}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") touch.current = null;
          }}
        >
          <TourViewpoint
            id={activeId}
            index={Math.max(0, stop - 1)}
            works={works}
            interactive={mode !== "walk"}
            inspect={open}
          />
          <div className="tour-world" ref={world} aria-hidden="true" />
          <div className="floor-label">
            <b /> {stop ? "Exhibition floor" : "Entrance hall"}
          </div>
          <button
            className="photo-pin live-pin"
            ref={marker}
            data-visible="true"
            aria-label={"Inspect " + active.title + " photograph"}
            onClick={inspect}
          >
            <span className="pin-disc">+</span>
            <span className="pin-hint">Inspect {active.title}</span>
          </button>
          {!walked && (
            <div className="initial-orientation">
              <span className="direction-line" />
              <span className="desktop-hint">
                Scroll to walk <i>·</i> Drag to look
              </span>
              <span className="phone-hint">
                Swipe up to walk <i>·</i> Drag to look
              </span>
            </div>
          )}
        </section>
        <footer className="tour-transport">
          <div className="tour-position" aria-live="polite" aria-atomic="true">
            <span className="tour-label">
              {stop
                ? "Exhibit " + num(stop) + " / " + num(works.length)
                : "Ground floor"}
            </span>
            <strong>{stop ? active.title : "Entrance hall"}</strong>
          </div>
          <nav className="tour-track" aria-label="Exhibit positions">
            {[null, ...works].map((w, i) => (
              <button
                key={w?.id || "entrance"}
                title={w?.title || "Entrance hall"}
                data-stop={w?.id || "entrance"}
                data-current={i === stop}
                aria-current={i === stop ? "location" : undefined}
                aria-label={"Walk to " + (w?.title || "the entrance")}
                onClick={() => go(i)}
              >
                <i />
              </button>
            ))}
          </nav>
          {stop > 0 && (
            <button
              className="dock-inspect"
              aria-label="Inspect print"
              onClick={inspect}
            >
              <Glyph kind="inspect" />
              <span>Inspect print</span>
            </button>
          )}
          <div className="travel-controls">
            <button
              className="tour-back"
              onClick={() => go(Math.round(lens.current.to) - 1)}
              disabled={!stop}
              aria-label="Walk back"
            >
              <Glyph kind="left" />
            </button>
            <button
              className="tour-forward"
              aria-label={
                stop === works.length ? "Return to entrance" : "Walk forward"
              }
              onClick={stop === works.length ? () => go(0) : forward}
            >
              <span>{stop === works.length ? "Entrance" : "Walk forward"}</span>
              <Glyph kind="right" />
            </button>
          </div>
        </footer>
      </div>
      <dialog
        className={
          "tour-dialog " +
          (typeof panel === "number" ? "tour-reader" : "tour-directory")
        }
        ref={modal}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={resume}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        aria-labelledby="tour-dialog-title"
      >
        {panel !== null && (
          <div className="tour-panel">
            <header>
              <span className="tour-label">
                {typeof panel === "number"
                  ? "Photograph label"
                  : panel === "map"
                    ? "Museum floor"
                    : "Visitor guide"}
              </span>
              <button aria-label="Close and return to tour" onClick={close}>
                <Glyph kind="close" />
              </button>
            </header>
            <div className="tour-modal-body">
              {typeof panel === "number" ? (
                <TourReading
                  work={works[panel]}
                  sequence={panel + 1}
                  total={works.length}
                  inbox={inbox}
                />
              ) : panel === "map" ? (
                <div className="directory-interior">
                  <h2 id="tour-dialog-title">Floor plan</h2>
                  <p>Select an exhibit to walk to its photograph.</p>
                  <div className="floor-diagram" aria-hidden="true">
                    <div className="diagram-aisle">
                      <span className="diagram-door" />
                    </div>
                    {works.map((w, i) => (
                      <span
                        key={w.id}
                        className={
                          "diagram-work " + (i % 2 === 0 ? "near" : "far")
                        }
                        data-current={stop === i + 1}
                        style={{
                          left:
                            12 + i * (80 / Math.max(1, works.length - 1)) + "%",
                        }}
                      >
                        {num(i + 1)}
                      </span>
                    ))}
                    {stop === 0 && <span className="diagram-start">◆</span>}
                  </div>
                  <ol className="tour-plan-list">
                    {[null, ...works].map((w, i) => (
                      <li key={i}>
                        <button
                          aria-current={i === stop ? "location" : undefined}
                          onClick={() => {
                            close();
                            go(i, true);
                          }}
                        >
                          <span>{num(i)}</span>
                          <strong>{w?.title || "Entrance hall"}</strong>
                          <small>{w?.year || "Start"}</small>
                          <Glyph kind="right" size={15} />
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="directory-interior">
                  <h2 id="tour-dialog-title">Walking the floor</h2>
                  <p>
                    The photographs are on open display. Select a print to read
                    who is pictured, what happened, and what the public record
                    establishes.
                  </p>
                  <dl className="tour-controls-list">
                    <div>
                      <dt>Walk</dt>
                      <dd>Scroll, swipe up or down, or use W and S.</dd>
                    </div>
                    <div>
                      <dt>Look around</dt>
                      <dd>
                        Drag across the floor or use the left and right arrow
                        keys. A and D move sideways.
                      </dd>
                    </div>
                    <div>
                      <dt>Inspect</dt>
                      <dd>
                        Click a photograph or its + marker. Press Escape to
                        return.
                      </dd>
                    </div>
                    <div>
                      <dt>Jump to an exhibit</dt>
                      <dd>Open the floor plan or press M.</dd>
                    </div>
                  </dl>
                  <button className="tour-motion-control" onClick={motion}>
                    {mode === "still"
                      ? "Use moving walkthrough"
                      : "Use still viewpoints"}
                  </button>
                </div>
              )}
            </div>
            <button className="tour-return" onClick={close}>
              <Glyph kind="left" /> Return to the floor
            </button>
          </div>
        )}
      </dialog>
      <noscript>
        <style>
          {
            ".virtual-tour,.tour-dialog{display:none!important}html,body{overflow:auto!important}"
          }
        </style>
        <section className="tour-without-js">
          <h1>Blood &amp; Betrayal</h1>
          <p>
            South Africa after 1994. Walk through the photographs in order.
            Select a title to read the account.
          </p>
          {works.map((w, i) => (
            <article key={w.id} id={w.id}>
              <figure>
                {w.image && <img src={w.image} alt={w.caption} />}
                <figcaption>
                  {w.caption} · {w.credit} · {w.license}
                </figcaption>
              </figure>
              <details>
                <summary>
                  {num(i + 1)}　{w.title}
                </summary>
                {w.paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
                {w.relatedPrint && (
                  <figure>
                    <img
                      loading="lazy"
                      src={w.relatedPrint.image}
                      alt={w.relatedPrint.caption}
                    />
                    <figcaption>
                      {w.relatedPrint.caption} · {w.relatedPrint.credit} ·{" "}
                      {w.relatedPrint.license}
                    </figcaption>
                  </figure>
                )}
                {w.comparison && (
                  <aside>
                    <h3>{w.comparison.title}</h3>
                    <figure>
                      <img
                        src={w.comparison.image}
                        alt={w.comparison.caption}
                        loading="lazy"
                      />
                      <figcaption>
                        {w.comparison.caption} · {w.comparison.credit}
                      </figcaption>
                    </figure>
                    <p>{w.comparison.text}</p>
                  </aside>
                )}
                <h3>Sources</h3>
                <ol>
                  {w.sources.map((s, j) => (
                    <li key={j}>
                      {s.title} · {s.url}
                    </li>
                  ))}
                </ol>
              </details>
            </article>
          ))}
        </section>
      </noscript>
    </>
  );
}
