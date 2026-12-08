"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { TourWork } from "@/lib/tour";
import type { TopicRoom } from "@/lib/topic-rooms";
import { TourViewpoint } from "./TourViewpoint";
import { RoomLabel } from "./RoomLabel";
import { RoomViewpoint } from "./RoomViewpoint";
import { useMuseumWalk } from "./useMuseumWalk";
import { Glyph } from "./TourGlyph";

type Panel = "map" | "guide" | number | null;
const num = (n: number) => String(n).padStart(2, "0");

export function VirtualTour({
  works,
  rooms,
  inbox = false,
}: {
  works: TourWork[];
  rooms: TopicRoom[];
  inbox?: boolean;
}) {
  const [room, setRoom] = useState<TopicRoom | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const activeRoom = useRef<TopicRoom | null>(null);
  const changeRoom = useCallback((next: TopicRoom | null) => {
    activeRoom.current = next;
    setRoom(next);
  }, []);
  useEffect(() => {
    const sync = () => {
      const parts = location.hash.slice(1).split("/");
      const next =
        parts[0] === "room"
          ? rooms.find((r) => r.id === parts[1]) || null
          : null;
      const leaving = activeRoom.current && !next;
      changeRoom(next);
      if (leaving)
        requestAnimationFrame(() => {
          const element = lastFocus.current;
          if (element?.isConnected && element.getClientRects().length)
            element.focus({ preventScroll: true });
          else
            document
              .querySelector<HTMLElement>(".main-hall .tour-stage")
              ?.focus({ preventScroll: true });
        });
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [rooms, changeRoom]);
  function enter(index: number, hallStop: number) {
    const next = rooms[index];
    if (!next) return;
    lastFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    // A visitor can select a side wall from the entrance or another hall stop.
    // Record that viewpoint before adding the room to browser history.
    history.replaceState(null, "", "#" + (works[hallStop - 1]?.id || "entrance"));
    history.pushState({ bbEnteredFromHall: true }, "", "#room/" + next.id);
    changeRoom(next);
  }
  function exit() {
    if (!room) return;
    if (history.state?.bbEnteredFromHall) {
      history.back();
      return;
    }
    history.replaceState(null, "", "#" + room.id);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  return (
    <>
      <MuseumFloor
        works={works}
        inactive={!!room}
        enter={enter}
        inbox={inbox}
      />
      {room && (
        <MuseumFloor
          key={room.id}
          works={works}
          room={room}
          inactive={false}
          exit={exit}
          inbox={inbox}
        />
      )}
    </>
  );
}

function MuseumFloor({
  works,
  room,
  inactive,
  enter,
  exit,
  inbox,
}: {
  works: TourWork[];
  room?: TopicRoom;
  inactive: boolean;
  enter?: (index: number, hallStop: number) => void;
  exit?: () => void;
  inbox: boolean;
}) {
  const [panel, setPanel] = useState<Panel>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  function show(value: Exclude<Panel, null>) {
    if (!modal.current?.open)
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    setPanel(value);
  }
  function select(index: number) {
    walk.freeze();
    if (room) show(index);
    else enter?.(index, walk.stop);
  }
  const walk = useMuseumWalk({
    room,
    works,
    inactive,
    modalOpen: panel !== null,
    onSelect: select,
    onShortcut: (k) => {
      if (k === "escape") {
        exit?.();
        return;
      }
      show(k === "m" ? "map" : "guide");
    },
  });
  const { stop, mode } = walk;
  const stations = room?.stations || works,
    total = stations.length;
  const index = Math.max(0, stop - 1),
    active = stations[index];
  const station = room?.stations[stop - 1],
    activeId = stop ? active.id : room ? "overview" : "entrance";
  const roomNumber = room ? works.findIndex((w) => w.id === room.id) + 1 : 0;
  const close = () => modal.current?.close();
  useEffect(() => {
    if (panel !== null && !modal.current?.open) modal.current?.showModal();
    modal.current?.querySelector(".tour-modal-body")?.scrollTo(0, 0);
  }, [panel]);
  useEffect(() => {
    if (!room) return;
    const id = requestAnimationFrame(() =>
      walk.stage.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(id);
  }, [room, walk.stage]);
  useEffect(() => {
    if (inactive && modal.current?.open) modal.current.close();
  }, [inactive]);
  function resume() {
    setPanel(null);
    if (!inactive) {
      const target = opener.current;
      if (target?.isConnected && target.getClientRects().length)
        target.focus({ preventScroll: true });
      else walk.stage.current?.focus({ preventScroll: true });
    }
  }
  const inspect = () => select(index);
  const title = stop ? active.title : room?.title || "Entrance hall";
  const actionLabel = room
    ? "Read wall label"
    : "Enter " + active.title + " room";
  return (
    <>
      <div
        hidden={inactive}
        inert={inactive}
        aria-hidden={inactive || undefined}
        className={"virtual-tour " + (room ? "topic-room" : "main-hall")}
        data-room={room?.id}
        style={
          room ? ({ "--room-ink": room.accent } as CSSProperties) : undefined
        }
      >
        <header className="tour-header">
          {room ? (
            <button
              className="room-exit"
              aria-label="Back to main hall"
              onClick={exit}
            >
              <Glyph kind="left" />
              <span>Main hall</span>
            </button>
          ) : (
            <button
              className="tour-brand"
              aria-label="Return to the entrance"
              onClick={() => walk.go(0)}
            >
              <img src="/mark.svg" alt="" />
              <span>
                BLOOD <i>&amp;</i> BETRAYAL
              </span>
            </button>
          )}
          <span className="header-rule" />
          <span className="tour-subbrand">
            {room ? room.title : "Virtual museum"}
          </span>
          <span className="tour-header-location">
            {room ? (
              <>
                Exhibition room <i>/</i> {num(roomNumber)}
              </>
            ) : (
              <>
                South Africa <i>/</i> After 1994
              </>
            )}
          </span>
          <nav aria-label="Museum controls">
            <button onClick={() => show("map")} className="nav-map">
              <Glyph kind={room ? "grid" : "map"} />
              {room ? "Room contents" : "Floor plan"}
            </button>
            <button onClick={() => show("guide")} aria-label="Visitor controls">
              <Glyph kind="help" />
            </button>
            {walk.canFull && (
              <button
                className="tour-fullscreen"
                onClick={walk.fullscreen}
                aria-label={
                  walk.full ? "Exit full screen" : "Enter full screen"
                }
              >
                <Glyph kind="expand" />
              </button>
            )}
          </nav>
        </header>
        <h1 className="tour-sr">
          {room
            ? room.title + " exhibition room"
            : "Blood & Betrayal. A photographic walk through South Africa after 1994."}
        </h1>
        <section
          className={"tour-stage" + (room ? " topic-room-stage" : "")}
          ref={walk.stage}
          role="region"
          aria-label={room ? room.title + " exhibition room" : "Museum floor"}
          tabIndex={0}
          data-mode={mode}
          data-stop={activeId}
          data-station={room ? activeId : undefined}
          onPointerDown={walk.pointerDown}
          onPointerMove={walk.pointerMove}
          onPointerUp={walk.pointerEnd}
          onPointerCancel={walk.cancelPointer}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") walk.cancelPointer();
          }}
        >
          {room ? (
            <RoomViewpoint
              room={room}
              station={station}
              inspect={inspect}
              select={select}
              interactive={mode !== "walk"}
            />
          ) : (
            <TourViewpoint
              id={activeId}
              index={index}
              works={works}
              interactive={mode !== "walk"}
              inspect={select}
            />
          )}
          <div
            className={"tour-world" + (room ? " topic-room-world" : "")}
            ref={walk.world}
            aria-hidden="true"
          />
          <div className={"floor-label" + (room ? " room-hud" : "")}>
            <b />
            {room ? room.subtitle : stop ? "Exhibition floor" : "Entrance hall"}
          </div>
          <button
            className={
              "photo-pin live-pin" + (room ? " room-pin" : " hall-portal")
            }
            ref={walk.marker}
            data-visible="true"
            aria-label={room ? "Read " + active.title : actionLabel}
            onClick={inspect}
          >
            <span className="pin-disc">{room ? "+" : "↗"}</span>
            <span className="pin-hint">
              {room ? active.title : "Enter " + active.title}
            </span>
          </button>
          {!walk.walked && (
            <div className="initial-orientation room-instruction">
              <span className="direction-line" />
              <span className="desktop-hint">
                {room
                  ? "Walk to a work · Click to read"
                  : "Scroll to walk · Select a picture to enter"}
              </span>
              <span className="phone-hint">
                {room
                  ? "Swipe to walk · Tap a work to read"
                  : "Swipe to walk · Tap a picture to enter"}
              </span>
            </div>
          )}
        </section>
        <footer className="tour-transport">
          <div className="tour-position" aria-live="polite" aria-atomic="true">
            <span className="tour-label">
              {room
                ? stop
                  ? station!.kind + " · " + num(stop) + " / " + num(total)
                  : "Room " + num(roomNumber) + " · " + total + " works"
                : stop
                  ? "Gallery " + num(stop) + " / " + num(total)
                  : "Ground floor"}
            </span>
            <strong>{title}</strong>
          </div>
          <nav
            className="tour-track"
            aria-label={room ? "Works in this room" : "Exhibit positions"}
          >
            {[null, ...stations].map((w, i) => (
              <button
                key={w?.id || "start"}
                title={w?.title || "Entrance"}
                data-stop={w?.id || "entrance"}
                data-current={i === stop}
                aria-current={i === stop ? "location" : undefined}
                aria-label={
                  "Walk to " +
                  (w?.title || (room ? "the room entrance" : "the entrance"))
                }
                onClick={() => walk.go(i)}
              >
                <i />
              </button>
            ))}
          </nav>
          {(stop > 0 || room) && (
            <button
              className="dock-inspect"
              aria-label={actionLabel}
              onClick={inspect}
            >
              <Glyph kind={room ? "inspect" : "right"} />
              <span>{room ? "Read wall label" : "Enter room"}</span>
            </button>
          )}
          <div className="travel-controls">
            <button
              className="tour-back"
              disabled={!stop}
              aria-label={room ? "Previous work" : "Walk back"}
              onClick={walk.back}
            >
              <Glyph kind="left" />
            </button>
            <button
              className="tour-forward"
              aria-label={
                stop === total
                  ? room
                    ? "Return to room entrance"
                    : "Return to entrance"
                  : room
                    ? "Next work"
                    : "Walk forward"
              }
              onClick={stop === total ? () => walk.go(0) : walk.forward}
            >
              <span>
                {stop === total
                  ? "Entrance"
                  : room
                    ? "Next work"
                    : "Walk forward"}
              </span>
              <Glyph kind="right" />
            </button>
          </div>
        </footer>
      </div>
      <dialog
        ref={modal}
        className={
          "tour-dialog " +
          (typeof panel === "number" ? "tour-reader" : "tour-directory")
        }
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={resume}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        aria-labelledby={room ? "room-panel-title" : "hall-panel-title"}
      >
        {panel !== null && (
          <div className="tour-panel">
            <header>
              <span className="tour-label">
                {typeof panel === "number"
                  ? "Wall label"
                  : panel === "guide"
                    ? "Visitor guide"
                    : room
                      ? "Room contents"
                      : "Museum floor"}
              </span>
              <button
                aria-label={
                  typeof panel === "number" ? "Close wall label" : "Close panel"
                }
                onClick={close}
              >
                <Glyph kind="close" />
              </button>
            </header>
            <div className="tour-modal-body">
              {typeof panel === "number" && room ? (
                <RoomLabel
                  room={room}
                  station={room.stations[panel]}
                  inbox={inbox}
                />
              ) : panel === "map" ? (
                <div className="directory-interior">
                  <h2 id={room ? "room-panel-title" : "hall-panel-title"}>
                    {room ? "Room contents" : "Floor plan"}
                  </h2>
                  <p>
                    {room
                      ? room.subtitle
                      : "Choose a photograph to walk to its room entrance."}
                  </p>
                  {!room && (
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
                            left: 12 + i * (80 / (works.length - 1)) + "%",
                          }}
                        >
                          {num(i + 1)}
                        </span>
                      ))}
                      {!stop && <span className="diagram-start">◆</span>}
                    </div>
                  )}
                  <ol
                    className={
                      "tour-plan-list" + (room ? " room-contents-list" : "")
                    }
                  >
                    {[null, ...stations].map((w, i) => (
                      <li key={i}>
                        <button
                          data-station-link={
                            room ? w?.id || "overview" : undefined
                          }
                          aria-current={i === stop ? "location" : undefined}
                          onClick={() => {
                            close();
                            walk.go(i, true);
                          }}
                        >
                          {room && w && "image" in w && w.image ? (
                            <img src={w.image} alt="" loading="lazy" />
                          ) : (
                            <span>{num(i)}</span>
                          )}
                          <strong>
                            {w?.title ||
                              (room ? "Room entrance" : "Entrance hall")}
                          </strong>
                          <small>
                            {w && "year" in w ? w.year : w ? num(i) : "Start"}
                          </small>
                          <Glyph kind="right" size={15} />
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="directory-interior">
                  <h2 id={room ? "room-panel-title" : "hall-panel-title"}>
                    Walking the {room ? "room" : "floor"}
                  </h2>
                  <p>
                    {room
                      ? "Move between the photographs and texts. Select a work to read its story, then close the label to resume from the same spot."
                      : "Select any photograph in the main hall to walk into the exhibition devoted to it."}
                  </p>
                  <dl className="tour-controls-list">
                    <div>
                      <dt>Walk</dt>
                      <dd>Scroll, swipe up or down, or use W and S.</dd>
                    </div>
                    <div>
                      <dt>Look around</dt>
                      <dd>
                        Drag across the floor or use the left and right arrows.
                        A and D move sideways.
                      </dd>
                    </div>
                    <div>
                      <dt>Find a work</dt>
                      <dd>
                        Press M for{" "}
                        {room ? "the room contents" : "the floor plan"}. Escape
                        closes a label or takes you out of the room.
                      </dd>
                    </div>
                  </dl>
                  <button className="tour-motion-control" onClick={walk.motion}>
                    {mode === "still"
                      ? "Use moving walkthrough"
                      : "Use still viewpoints"}
                  </button>
                </div>
              )}
            </div>
            <button className="tour-return" onClick={close}>
              <Glyph kind="left" />
              {room ? "Return to the room" : "Return to the floor"}
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
