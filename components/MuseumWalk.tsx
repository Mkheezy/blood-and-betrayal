"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { rooms } from "@/lib/museum";
import { photos, people, sluggify } from "@/lib/model";
import { Icon } from "./Shared";
import { Gallery } from "./Gallery";
import { Rights, Mandela } from "./Exhibits";
import type { mountMuseum } from "@/lib/museum-scene";

function syncFilm(video: HTMLVideoElement | null, position: number) {
  if (!video || video.readyState < 1 || video.seeking) return;
  const time = Math.max(0, Math.min(position, video.duration - 0.03));
  if (Number.isFinite(time) && Math.abs(video.currentTime - time) > 0.027)
    video.currentTime = time;
}

type Panel = "guide" | "work" | "sources" | null;

export function MuseumWalk() {
  const track = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    world = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    progress = useRef(0);
  const film = useRef<HTMLVideoElement>(null);
  const scene = useRef<ReturnType<typeof mountMuseum> | null>(null);
  const [index, select] = useState(0),
    [panel, setPanel] = useState<Panel>(null);
  const [mode, setMode] = useState<"starting" | "walk" | "film" | "still">(
    "starting",
  );
  const [selectedPlate, setSelectedPlate] = useState<string | null>(null);
  const room = rooms[index],
    photo = room.photo ? photos[room.photo] : null;
  const inspected = selectedPlate ? photos[selectedPlate] : photo;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function preferences() {
      const root = document.documentElement;
      setMode(
        root.dataset.motion === "off" ||
          root.dataset.data === "low" ||
          (media.matches && root.dataset.motion !== "on")
          ? "still"
          : "walk",
      );
    }
    preferences();
    window.addEventListener("exhibit-preferences", preferences);
    media.addEventListener("change", preferences);
    return () => {
      window.removeEventListener("exhibit-preferences", preferences);
      media.removeEventListener("change", preferences);
    };
  }, []);
  useEffect(() => {
    if (mode !== "walk") return;
    let active = true;
    const host = world.current;
    const lost = () => setMode("film");
    host?.addEventListener("webglcontextlost", lost, true);
    import("@/lib/museum-scene")
      .then(({ mountMuseum }) => {
        if (!active || !world.current) return;
        try {
          scene.current = mountMuseum(world.current, progress.current, (id) => {
            setSelectedPlate(id);
            setPanel("work");
            dialog.current?.showModal();
          });
        } catch {
          setMode("film");
        }
      })
      .catch(() => {
        if (active) setMode("film");
      });
    return () => {
      active = false;
      host?.removeEventListener("webglcontextlost", lost, true);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [mode]);
  useEffect(() => {
    let frame = 0;
    function measure() {
      frame = 0;
      if (!track.current || !stage.current) return;
      const rect = track.current.getBoundingClientRect(),
        stride =
          (track.current.offsetHeight - stage.current.offsetHeight) /
          (rooms.length - 1);
      const top = parseFloat(getComputedStyle(stage.current).top) || 0;
      const p = Math.max(
        0,
        Math.min(rooms.length - 1, (top - rect.top) / Math.max(1, stride)),
      );
      progress.current = p;
      scene.current?.move(p);
      syncFilm(film.current, p);
      select(Math.round(p));
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    const resize = new ResizeObserver(update);
    if (track.current) resize.observe(track.current);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
  }, [index]);
  const go = useCallback((n: number) => {
    const target = document.getElementById(rooms[n]?.id ?? "explore");
    if (!target) return;
    dialog.current?.close();
    const adjacent = Math.abs(n - progress.current) <= 1.05;
    if (location.hash !== "#" + target.id)
      history.pushState(null, "", "#" + target.id);
    target.scrollIntoView({
      behavior:
        adjacent && document.documentElement.dataset.motion !== "off"
          ? "smooth"
          : "instant",
    });
  }, []);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        (e.target as HTMLElement).closest(
          "input,select,textarea,button,a,[contenteditable]",
        )
      )
        return;
      if (
        !track.current ||
        track.current.getBoundingClientRect().bottom < innerHeight * 0.5
      )
        return;
      if (e.key === "ArrowRight" && index < rooms.length - 1) {
        e.preventDefault();
        go(index + 1);
      }
      if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        go(index - 1);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [index, go]);
  function open(p: Panel) {
    setSelectedPlate(null);
    setPanel(p);
    dialog.current?.showModal();
  }
  return (
    <div
      className="walk-track"
      ref={track}
      data-room={room.id}
      data-mode={mode}
    >
      <span
        className="walk-alias"
        id="marikana"
        aria-hidden="true"
        style={{ top: "calc(4 * var(--walk-stride))" }}
      />
      {rooms.map((r, i) => (
        <div
          aria-hidden="true"
          key={r.id}
          className="walk-anchor"
          id={r.id}
          style={{ top: "calc(" + i + " * var(--walk-stride))" }}
        />
      ))}
      <div className="walk-stage" ref={stage}>
        <div className="walk-view">
          <picture className="walk-poster" aria-hidden="true">
            <source
              media="(max-width: 700px)"
              srcSet={"/museum/" + room.id + "-small.webp"}
            />
            <img
              src={"/museum/" + room.id + ".webp"}
              alt=""
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </picture>
          {mode === "film" && (
            <video
              ref={film}
              className="walk-film"
              aria-hidden="true"
              muted
              playsInline
              preload="auto"
              onLoadedData={(e) => {
                syncFilm(e.currentTarget, progress.current);
                e.currentTarget.dataset.ready = "true";
              }}
              onSeeked={(e) => syncFilm(e.currentTarget, progress.current)}
              onError={(event) => {
                if (event.target === event.currentTarget) setMode("still");
              }}
            >
              <source
                media="(max-width:700px)"
                src="/museum/walk-small.webm"
                type="video/webm"
              />
              <source
                media="(max-width:700px)"
                src="/museum/walk-small.mp4"
                type="video/mp4"
              />
              <source src="/museum/walk.webm" type="video/webm" />
              <source src="/museum/walk.mp4" type="video/mp4" />
            </video>
          )}
          <div className="walk-world" ref={world} aria-hidden="true" />
          <div className="walk-scrim" />
          <div className="walk-top">
            <span className="museum-kicker">
              <i /> Virtual museum
            </span>
            <span>
              South Africa <b>/</b> Photographic collection
            </span>
          </div>
          <div className="walk-copy" key={room.id}>
            {index > 0 && <h1 className="sr-only">Blood &amp; Betrayal</h1>}
            <div className="walk-room-label">
              <i />
              {index === 0 ? "The permanent exhibition" : room.date}
            </div>
            {index === 0 ? (
              <h1>
                <span>BLOOD</span>
                <span>
                  <em>&amp;</em> BETRAYAL<span className="title-dot">.</span>
                </span>
              </h1>
            ) : (
              <h2 aria-label={index === 4 ? "Marikana" : room.title.join(" ")}>
                <span>{room.title[0]}</span>
                <span>{room.title[1]}</span>
              </h2>
            )}
            {index === 0 ? (
              <p className="walk-tagline">
                Money can be recovered. <em>Lives cannot.</em>
              </p>
            ) : (
              <p className="walk-intro">{room.intro}</p>
            )}
            <div className="walk-actions">
              {index === 0 ? (
                <a
                  href="#before"
                  className="walk-cta"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      go(1);
                    }
                  }}
                >
                  Enter exhibition <Icon name="arrow" />
                </a>
              ) : (
                <button
                  className="walk-cta"
                  onClick={() => open(room.sources ? "sources" : "work")}
                >
                  {room.sources
                    ? "View aftermath photographs"
                    : index === 5
                      ? "Read their stories"
                      : index === 6
                        ? "Open the records"
                        : "Inspect this exhibit"}{" "}
                  <Icon name="arrow" />
                </button>
              )}
              {index === 0 ? (
                <a className="walk-skip" href="/archive">
                  Skip introduction
                </a>
              ) : (
                room.sources && (
                  <button className="walk-skip" onClick={() => open("work")}>
                    Wall label
                  </button>
                )
              )}
            </div>
          </div>
          <button
            className="walk-plate"
            onClick={() => open("work")}
            aria-label={"Inspect " + room.plate}
          >
            <span className="plate-icon">
              <Icon name="frame" />
            </span>
            <span>
              <b>{room.plate}</b>
              <small>
                {photo ? photo.credit : "Individual memorial records"}
              </small>
            </span>
            <Icon name="external" size={13} />
          </button>
        </div>
        <div className="walk-dock">
          <div className="walk-position" aria-live="polite" aria-atomic="true">
            <span>
              Room <b>{String(index + 1).padStart(2, "0")}</b> / 07{" "}
              <span className="walk-swipe">· Swipe up</span>
            </span>
            <strong>{room.name}</strong>
          </div>
          <div className="walk-stops" aria-label="Rooms">
            {rooms.map((r, i) => (
              <a
                key={r.id}
                href={"#" + r.id}
                aria-label={"Room " + (i + 1) + ", " + r.name}
                aria-current={index === i ? "step" : undefined}
              >
                <i />
              </a>
            ))}
          </div>
          <span className="walk-instruction">
            <Icon name="down" /> Scroll to walk
          </span>
          <button className="walk-guide" onClick={() => open("guide")}>
            <svg
              viewBox="0 0 22 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="m1 4 6-2 7 3 7-2v13l-7 2-7-3-6 2zM7 2v13m7-10v13" />
            </svg>
            Room guide
          </button>
          <div className="walk-arrows">
            <button
              disabled={index === 0}
              onClick={() => go(index - 1)}
              aria-label="Previous room"
            >
              ←
            </button>
            <button
              onClick={() => go(index + 1)}
              aria-label={index === 6 ? "Leave the gallery" : "Next room"}
            >
              →
            </button>
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="museum-dialog"
        aria-labelledby="walk-panel-title"
        onClose={() => {
          setPanel(null);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {panel && (
          <div className="museum-panel">
            <div className="museum-panel-top">
              <span className="museum-kicker">
                Blood &amp; Betrayal · Virtual museum
              </span>
              <button
                aria-label="Close panel"
                autoFocus
                onClick={() => dialog.current?.close()}
              >
                <Icon name="close" />
              </button>
            </div>
            {panel === "guide" ? (
              <>
                <h2 id="walk-panel-title">Room guide.</h2>
                <p>Scroll to walk, or choose a room to go there directly.</p>
                <ol className="walk-guide-list">
                  {rooms.map((r, i) => (
                    <li key={r.id}>
                      <button
                        onClick={() => go(i)}
                        aria-current={index === i ? "step" : undefined}
                      >
                        <span>0{i + 1}</span>
                        <strong>{r.name}</strong>
                        {index === i ? (
                          <small>You are here</small>
                        ) : (
                          <Icon name="arrow" />
                        )}
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            ) : panel === "sources" ? (
              <>
                <div className="walk-room-label">{room.date}</div>
                <h2 id="walk-panel-title">{room.name} evidence.</h2>
                <div className="walk-warning">
                  <b>Graphic historical material</b>
                  <p>
                    {room.id === "after"
                      ? "The original reporting shows the bodies of mineworkers, blood and footage of the shootings."
                      : "The original photograph shows people who were killed or wounded at Sharpeville."}{" "}
                    You can read the case without opening these images.
                  </p>
                  {room.sources?.[0] && (
                    <a
                      className="walk-cta"
                      href={room.sources[0].url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {room.sources[0].label} ↗
                      <span className="sr-only">
                        {" "}
                        (opens at the publisher in a new tab)
                      </span>
                    </a>
                  )}
                </div>
                {room.sources?.[0] && (
                  <div className="walk-source-credit">
                    <strong>{room.sources[0].publisher}</strong>
                    <p>{room.sources[0].detail}</p>
                  </div>
                )}
                <div className="walk-source-list">
                  {room.sources?.slice(1).map((s) => (
                    <article key={s.url}>
                      <span className="museum-kicker">{s.publisher}</span>
                      <p>{s.detail}</p>
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.label} ↗
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </article>
                  ))}
                </div>
                <div className="walk-related">
                  {room.links.map(([n, url]) => (
                    <a key={url} href={url}>
                      {n} <Icon name="arrow" />
                    </a>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="walk-room-label">{room.date}</div>
                <h2 id="walk-panel-title">{room.name}.</h2>
                {inspected && (
                  <figure className="walk-full-frame">
                    <img
                      src={"/media/" + inspected.id + ".webp"}
                      alt={inspected.caption}
                    />
                    <figcaption>
                      {inspected.caption}
                      <small>
                        {inspected.credit} ·{" "}
                        <a href={inspected.terms}>{inspected.license}</a> ·{" "}
                        <a href={inspected.source}>Original photograph ↗</a>
                      </small>
                    </figcaption>
                  </figure>
                )}
                <p>{room.intro}</p>
                {room.companion && (
                  <a
                    className="walk-companion"
                    href={"/evidence/photo-" + room.companion}
                  >
                    {photos[room.companion].caption} ·{" "}
                    {photos[room.companion].credit} ↗
                  </a>
                )}
                {index === 5 && (
                  <div className="walk-related">
                    {people.map((p) => (
                      <a key={p.name} href={"/memorial/" + sluggify(p.name)}>
                        {p.name}
                        <Icon name="arrow" />
                      </a>
                    ))}
                  </div>
                )}
                <div className="walk-related">
                  {room.links.map(([n, url]) => (
                    <a key={url} href={url}>
                      {n}
                      <Icon name="arrow" />
                    </a>
                  ))}
                </div>
                {index === 1 && (
                  <details className="walk-extra">
                    <summary>
                      More photographs from the apartheid archive
                    </summary>
                    <Gallery
                      ids={[
                        "pass",
                        "removal",
                        "market",
                        "police",
                        "funeral",
                        "prison",
                      ]}
                    />
                  </details>
                )}
                {index === 3 && (
                  <>
                    <Rights />
                    <Mandela />
                  </>
                )}
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
