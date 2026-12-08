"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { rooms, roomAnchor, wings } from "@/lib/museum";
import { photos, people, records, sluggify } from "@/lib/model";
import { Icon } from "./Shared";
import { CollectionPlate } from "./CollectionPlate";
import { GalleryTableau } from "./GalleryTableau";
import { exhibits } from "@/lib/interpretation";
import { Gallery } from "./Gallery";
import { Rights, Mandela } from "./Exhibits";
import type { mountMuseum } from "@/lib/museum-scene";

function syncFilm(video: HTMLVideoElement | null, position: number) {
  if (!video || video.readyState < 1 || video.seeking) return;
  const time = Math.max(0, Math.min(position, video.duration - 0.03));
  if (Number.isFinite(time) && Math.abs(video.currentTime - time) > 0.027)
    video.currentTime = time;
}

type Panel = "guide" | "work" | "photographs" | null;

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
  const currentPrint = useRef<{
    index: number;
    image: HTMLImageElement;
  } | null>(null);
  const [mounted, setMounted] = useState<{
    id: string;
    image: HTMLImageElement;
  } | null>(null);
  const room = rooms[index],
    photo = room.photo ? photos[room.photo] : null;
  const plate = exhibits.find((p) => p.caseId === room.caseId);
  const onWall = mounted && mounted.id === plate?.id ? mounted : null;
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
            setSelectedPlate(id.startsWith("@") ? null : id);
            setPanel(id === "@wallprint" ? "photographs" : "work");
          });
          if (currentPrint.current)
            scene.current.mountPrint(
              currentPrint.current.index,
              currentPrint.current.image,
            );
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
      // Move through the entrance arch before the live gallery takes over.
      const threshold = Math.min(1, p / 0.8);
      stage.current.style.setProperty("--entry-opacity", String(1 - threshold));
      stage.current.style.setProperty(
        "--entry-scale",
        String(1 + 0.22 * threshold),
      );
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
    setMounted(null);
  }, [index]);
  useLayoutEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
  }, [panel]);
  useEffect(() => {
    currentPrint.current = onWall ? { index, image: onWall.image } : null;
    scene.current?.mountPrint(index, onWall?.image ?? null);
  }, [onWall, index, mode]);
  async function mountPhotograph(image: HTMLImageElement) {
    if (!plate) return;
    try {
      await image.decode();
    } catch {
      return;
    }
    if (
      !dialog.current?.open ||
      !image.isConnected ||
      rooms[Math.round(progress.current)].caseId !== plate.caseId
    )
      return;
    setMounted({ id: plate.id, image });
    dialog.current.close();
  }
  const go = useCallback((n: number) => {
    const next = rooms[n];
    const target = document.getElementById(next ? roomAnchor(next) : "explore");
    if (!target) return;
    dialog.current?.close();
    const adjacent = Math.abs(n - progress.current) <= 1.05;
    if (location.hash !== "#" + target.id)
      history.pushState(null, "", "#" + target.id);
    target.scrollIntoView({
      behavior:
        adjacent &&
        track.current?.dataset.mode !== "still" &&
        document.documentElement.dataset.motion !== "off"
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
  }
  return (
    <div
      className="walk-track"
      ref={track}
      data-room={room.id}
      data-mounted={onWall?.id}
      data-mode={mode}
      style={{ "--room-intervals": rooms.length - 1 } as React.CSSProperties}
    >
      <span
        className="walk-alias"
        id="marikana"
        aria-hidden="true"
        style={{
          top:
            "calc(" +
            rooms.findIndex((r) => r.id === "after") +
            " * var(--walk-stride))",
        }}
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
          {index <= 1 && (
            <GalleryTableau
              image="/media/funeral.webp"
              small="/media-lite/funeral.webp"
              caption={photos.funeral.caption}
              onInspect={index === 0 ? () => open("work") : undefined}
            />
          )}
          {onWall && plate && mode !== "walk" && (
            <GalleryTableau
              mounted
              image={"/collection/" + plate.id + ".jpg"}
              caption={plate.caption}
              onInspect={() => open("photographs")}
            />
          )}
          <div className="walk-scrim" />
          <div className="walk-top">
            <span className="museum-kicker">
              <i /> {index === 0 ? "Virtual museum" : room.wing}
            </span>
            <span>
              South Africa <b>/</b> The permanent collection
            </span>
          </div>
          <div className="walk-copy" key={room.id}>
            {index > 0 && <h1 className="sr-only">Blood &amp; Betrayal</h1>}
            <div className="walk-room-label">
              <i />
              {index === 0
                ? "An independent South African exhibition"
                : room.date}
            </div>
            {index === 0 ? (
              <h1>
                <span>BLOOD</span>
                <span>
                  <em>&amp;</em> BETRAYAL<span className="title-dot">.</span>
                </span>
              </h1>
            ) : (
              <h2
                aria-label={
                  room.caseId === "marikana" ? "Marikana" : room.title.join(" ")
                }
              >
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
              ) : room.caseId ? (
                <a className="walk-cta" href={"/museum/" + room.caseId}>
                  {room.caseId === "marikana"
                    ? "Meet Mgcineni Noki"
                    : "Read the story"}{" "}
                  <Icon name="arrow" />
                </a>
              ) : (
                <button className="walk-cta" onClick={() => open("work")}>
                  {room.id === "people"
                    ? "Read their stories"
                    : "Open the records"}{" "}
                  <Icon name="arrow" />
                </button>
              )}
              {index === 0 ? (
                <a className="walk-skip" href="/museum">
                  Skip introduction
                </a>
              ) : (
                plate && (
                  <button
                    className="walk-skip"
                    onClick={() =>
                      onWall ? setMounted(null) : open("photographs")
                    }
                  >
                    {onWall ? "Hide photograph" : "View photograph"}
                  </button>
                )
              )}
            </div>
          </div>
          <button
            className="walk-plate"
            onClick={() => open(onWall ? "photographs" : "work")}
            aria-label={
              "Inspect " + (onWall && plate ? plate.title : room.plate)
            }
          >
            <span className="plate-icon">
              <Icon name="frame" />
            </span>
            <span>
              <b>{onWall && plate ? plate.title : room.plate}</b>
              <small>
                {onWall && plate
                  ? plate.credit
                  : photo
                    ? photo.credit
                    : room.id === "people"
                      ? "Individual memorial records"
                      : "Exhibition wall label"}
              </small>
            </span>
            <Icon name="arrow" size={13} />
          </button>
        </div>
        <div className="walk-dock">
          <div className="walk-position" aria-live="polite" aria-atomic="true">
            <span>
              Room <b>{String(index + 1).padStart(2, "0")}</b> /{" "}
              {String(rooms.length).padStart(2, "0")}{" "}
              <span className="walk-swipe">· Swipe up</span>
            </span>
            <strong>{room.name}</strong>
          </div>
          <nav className="wing-stops" aria-label="Museum wings">
            {wings.slice(1).map((wing) => {
              const first = rooms.findIndex((item) => item.wing === wing);
              return (
                <a
                  key={wing}
                  href={"#" + roomAnchor(rooms[first])}
                  aria-current={room.wing === wing ? "location" : undefined}
                >
                  {wing}
                </a>
              );
            })}
          </nav>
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
              aria-label={
                index === rooms.length - 1 ? "Leave the gallery" : "Next room"
              }
            >
              <span className="next-room-title">
                {rooms[index + 1]?.name ?? "Exit"}
              </span>{" "}
              →
            </button>
          </div>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="museum-dialog"
        data-panel={panel}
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
                <p>Follow the rooms in order, or choose a stop below.</p>
                <nav className="floor-plan" aria-label="Gallery floor plan">
                  {rooms.map((r, i) => (
                    <button
                      key={r.id}
                      title={r.name}
                      onClick={() => go(i)}
                      data-wing={r.wing}
                      aria-label={"Go to room " + (i + 1)}
                      aria-description={r.name}
                      aria-current={i === index ? "location" : undefined}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </button>
                  ))}
                </nav>
                <div className="wing-directory">
                  {wings.map((wing) => (
                    <section key={wing}>
                      <h3>{wing}</h3>
                      <ol className="walk-guide-list">
                        {rooms.map(
                          (r, i) =>
                            r.wing === wing && (
                              <li key={r.id}>
                                <button
                                  onClick={() => go(i)}
                                  aria-current={
                                    index === i ? "step" : undefined
                                  }
                                >
                                  <span>{String(i + 1).padStart(2, "0")}</span>
                                  <strong>{r.name}</strong>
                                  <small>
                                    {index === i
                                      ? "You are here"
                                      : r.caseId
                                        ? r.date.split(" · ").at(-1)
                                        : ""}
                                  </small>
                                  <Icon name="arrow" />
                                </button>
                              </li>
                            ),
                        )}
                      </ol>
                    </section>
                  ))}
                </div>
              </>
            ) : panel === "photographs" && plate ? (
              <>
                <h2 id="walk-panel-title">{room.name}</h2>
                <CollectionPlate
                  key={plate.id}
                  plate={plate}
                  wall
                  initiallyOpen={Boolean(onWall)}
                  onMountImage={mountPhotograph}
                  onHide={() => setMounted(null)}
                />
                <a className="walk-return" href={"/museum/" + room.caseId}>
                  Read the story <Icon name="arrow" />
                </a>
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
                        {inspected.credit} · <span>{inspected.license}</span> ·{" "}
                        <a href={"/evidence/photo-" + inspected.id}>
                          Catalogue record →
                        </a>
                      </small>
                    </figcaption>
                  </figure>
                )}
                <p>{room.intro}</p>
                {room.id === "opening" && (
                  <p className="architecture-credit">
                    The limestone entrance is an imagined museum interior. The
                    print is Gideon Mendel’s documentary photograph of a funeral
                    in Queenstown in 1985.
                  </p>
                )}
                {room.id === "after" && (
                  <p>
                    The low rail has one light for each of the 34 mineworkers
                    killed on 16 August 2012.
                  </p>
                )}
                {room.companion && (
                  <a
                    className="walk-companion"
                    href={"/evidence/photo-" + room.companion}
                  >
                    {photos[room.companion].caption} ·{" "}
                    {photos[room.companion].credit} ↗
                  </a>
                )}
                {room.id === "people" && (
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
                {room.id === "public-record" && (
                  <div className="reading-index">
                    {records.map((r) => (
                      <a key={r.id} href={"/museum/" + r.id}>
                        <small>{r.date}</small>
                        <strong>{r.title}</strong>
                        <Icon name="arrow" />
                      </a>
                    ))}
                  </div>
                )}
                {room.caseId && (
                  <a className="walk-cta" href={"/museum/" + room.caseId}>
                    Read this story <Icon name="arrow" />
                  </a>
                )}
                {room.id === "before" && (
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
                {room.id === "transition" && (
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
