"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { TopicRoom } from "@/lib/topic-rooms";
import { TourViewpoint } from "./TourViewpoint";
import { RoomLabel } from "./RoomLabel";
import { RoomViewpoint } from "./RoomViewpoint";
import { useMuseumWalk } from "./useMuseumWalk";
import { Glyph } from "./TourGlyph";

import type { MuseumFloorData, FloorNumber } from "@/lib/museum-floors";
import { entranceFragment, readMuseumLocation } from "@/lib/museum-location";
import { LiftDirectory, HallPlaque } from "./MuseumWayfinding";

type Panel = "map" | "guide" | "lift" | { plaque: number } | number | null;
const num = (n: number) => String(n).padStart(2, "0");

export function VirtualTour({
  floors,
  inbox = false,
}: {
  floors: MuseumFloorData[];
  inbox?: boolean;
}) {
  const [place, setPlace] = useState<{
    floor: MuseumFloorData;
    room: TopicRoom | null;
  }>({ floor: floors[0], room: null });
  const [arrival, setArrival] = useState(0);
  const lastFocus = useRef<HTMLElement | null>(null);
  const activeRoom = useRef<TopicRoom | null>(null);
  const { floor, room } = place;
  useEffect(() => {
    const sync = () => {
      const next = readMuseumLocation(location.hash, floors);
      const leaving = activeRoom.current && !next.room;
      activeRoom.current = next.room;
      setPlace(next);
      if (leaving)
        requestAnimationFrame(() => {
          const el = lastFocus.current;
          if (el?.isConnected && el.getClientRects().length)
            el.focus({ preventScroll: true });
          else
            document
              .querySelector<HTMLElement>(".main-hall .tour-stage")
              ?.focus({ preventScroll: true });
        });
    };
    function adoptNativeFragment(event: PopStateEvent) {
      // Address-bar and in-document fragment changes create a native history
      // entry. Let Next adopt its URL before an earlier lift transition commits.
      if (event.state === null && location.hash) {
        history.replaceState(null, "", location.href);
      }
    }
    sync();
    window.addEventListener("popstate", adoptNativeFragment);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", adoptNativeFragment);
      window.removeEventListener("hashchange", sync);
    };
  }, [floors]);

  function syncLocation() {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  function enter(index: number, hallStop: number) {
    const next = floor.rooms[index];
    if (!next) return;
    lastFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const origin =
      floor.works[hallStop - 1]?.id || entranceFragment(floor.number);
    history.replaceState(null, "", "#" + origin);
    history.pushState({ bbEnteredFromHall: true }, "", "#room/" + next.id);
    syncLocation();
  }
  function exit() {
    if (!room) return;
    if (history.state?.bbEnteredFromHall) {
      history.back();
      return;
    }
    history.replaceState(null, "", "#" + room.id);
    syncLocation();
  }
  function visitPartner() {
    if (!room?.pairedRoom) return;
    history.pushState(null, "", "#room/" + room.pairedRoom);
    syncLocation();
  }
  function ride(number: FloorNumber) {
    if (number === floor.number && !room) return;
    history.pushState(null, "", "#" + entranceFragment(number));
    setArrival((value) => value + 1);
    syncLocation();
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(".main-hall .tour-stage")
        ?.focus({ preventScroll: true }),
    );
  }
  const shared = { floor, floors, ride, inbox };
  return (
    <>
      <MuseumFloor
        key={"hall-" + floor.number}
        {...shared}
        inactive={!!room}
        enter={enter}
      />
      {room && (
        <MuseumFloor
          key={room.id}
          {...shared}
          room={room}
          inactive={false}
          exit={exit}
          visitPartner={visitPartner}
        />
      )}
      {!!arrival && (
        <div aria-hidden="true" key={arrival} className="lift-arrival">
          <span />
          <span />
        </div>
      )}
    </>
  );
}

function MuseumFloor({
  floor,
  floors,
  room,
  inactive,
  enter,
  exit,
  visitPartner,
  ride,
  inbox,
}: {
  floor: MuseumFloorData;
  floors: MuseumFloorData[];
  room?: TopicRoom;
  inactive: boolean;
  enter?: (index: number, hallStop: number) => void;
  exit?: () => void;
  visitPartner?: () => void;
  ride: (number: FloorNumber) => void;
  inbox: boolean;
}) {
  const works = floor.works;
  const partner = room?.pairedRoom
    ? floor.rooms.find((r) => r.id === room.pairedRoom)
    : undefined;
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
    floor,
    inactive,
    onDoor: () => exit?.(),
    onLift: () => show("lift"),
    onPlaque: (index) => show({ plaque: index }),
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
  const atDoor = !!room && stop > total;
  const index = Math.max(0, Math.min(stop - 1, total - 1)),
    active = stations[index];
  const station = room?.stations[stop - 1],
    activeId = atDoor
      ? "exit"
      : stop
        ? active.id
        : room
          ? "overview"
          : floor.number === 1
            ? "entrance"
            : "floor-" + floor.number;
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
  const inspect = () => (atDoor ? walk.throughDoor() : select(index));
  const title = atDoor
    ? "Door to the main hall"
    : stop
      ? active.title
      : room?.title || (floor.number === 1 ? "Entrance hall" : floor.title);
  const actionLabel = atDoor
    ? "Walk through the doorway"
    : room
      ? "Read wall label"
      : "Enter " + active.title + " room";
  return (
    <>
      <div
        hidden={inactive}
        inert={inactive}
        aria-hidden={inactive || undefined}
        className={"virtual-tour " + (room ? "topic-room" : "main-hall")}
        data-floor={floor.number}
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
              onClick={walk.leaveViaDoor}
            >
              <Glyph kind="left" />
              <span>Main hall</span>
            </button>
          ) : (
            <button
              className="tour-brand"
              aria-label="Blood & Betrayal · Return to the entrance"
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
                Floor {num(floor.number)} <i>/</i> Room {num(roomNumber)}
              </>
            ) : (
              <>
                Floor {num(floor.number)} <i>/</i> {floor.title}
              </>
            )}
          </span>
          <nav aria-label="Museum controls">
            <button
              className="nav-lift"
              aria-label="Museum lift"
              onClick={() => show("lift")}
            >
              <Glyph kind="lift" />
              <span>Lift</span>
            </button>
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
            : "Blood & Betrayal. A photographic walk through South African history."}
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
              atDoor={atDoor}
              throughDoor={walk.throughDoor}
              station={station}
              inspect={inspect}
              select={select}
              interactive={mode !== "walk"}
            />
          ) : (
            <TourViewpoint
              id={activeId}
              onLift={() => show("lift")}
              onPlaque={(index) => show({ plaque: index })}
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
            {room
              ? room.subtitle
              : "Floor " + num(floor.number) + " · " + floor.title}
          </div>
          <button
            className={
              "photo-pin live-pin" + (room ? " room-pin" : " hall-portal")
            }
            hidden={atDoor}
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
          {stop > 0 && !atDoor && (
            <button
              className="nearby-plaque"
              aria-label={"Read plaque for " + active.title}
              onClick={() => (room ? show(index) : show({ plaque: index }))}
            >
              <Glyph kind="plaque" size={19} />
              <span>
                <small>Read plaque for</small>
                <strong>{active.title}</strong>
              </span>
            </button>
          )}
          {!room && floor.number > 1 && !stop && (
            <aside className="comparison-intro">
              <p>{floor.question}</p>
              <span>{works.map((w) => w.year).join("   /   ")}</span>
            </aside>
          )}
          {!walk.walked && (room || floor.number === 1) && (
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
                ? atDoor
                  ? "Exit · Floor " + num(floor.number)
                  : stop
                    ? station!.kind + " · " + num(stop) + " / " + num(total)
                    : "Room " + num(roomNumber) + " · " + total + " works"
                : stop
                  ? "Gallery " + num(stop) + " / " + num(total)
                  : "Floor " + num(floor.number) + " of 03"}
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
            {room && (
              <button
                className="door-stop"
                title="Room doorway"
                aria-label="Walk to the room doorway"
                data-current={atDoor}
                aria-current={atDoor ? "location" : undefined}
                onClick={walk.approachDoor}
              >
                <Glyph kind="door" size={16} />
              </button>
            )}
          </nav>
          {!atDoor && (stop > 0 || room) && (
            <button
              className="dock-inspect"
              aria-label={actionLabel}
              onClick={inspect}
            >
              <Glyph kind={room ? "inspect" : "right"} />
              <span>{room ? "Read wall label" : "Enter"}</span>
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
                room
                  ? atDoor
                    ? "Walk through the doorway"
                    : stop === total
                      ? "Walk to the doorway"
                      : "Next work"
                  : stop === total
                    ? "Return to entrance"
                    : "Walk forward"
              }
              onClick={
                room
                  ? atDoor
                    ? walk.throughDoor
                    : stop === total
                      ? walk.approachDoor
                      : walk.forward
                  : stop === total
                    ? () => walk.go(0)
                    : walk.forward
              }
            >
              <span>
                {room
                  ? atDoor
                    ? "Through the doorway"
                    : stop === total
                      ? "Doorway"
                      : "Next work"
                  : stop === total
                    ? "Entrance"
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
          (typeof panel === "number" || (panel && typeof panel === "object")
            ? "tour-reader"
            : "tour-directory")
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
                  : panel === "lift"
                    ? "Museum lift"
                    : typeof panel === "object"
                      ? "Photograph plaque"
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
                  partner={partner}
                  visitPartner={visitPartner}
                />
              ) : panel === "lift" ? (
                <LiftDirectory
                  floors={floors}
                  current={floor.number}
                  inRoom={!!room}
                  titleId={room ? "room-panel-title" : "hall-panel-title"}
                  travel={(number) => {
                    close();
                    ride(number);
                  }}
                />
              ) : typeof panel === "object" && panel !== null ? (
                <HallPlaque
                  work={works[panel.plaque]}
                  openRoom={() => {
                    close();
                    select(panel.plaque);
                  }}
                />
              ) : panel === "map" ? (
                <div className="directory-interior">
                  <h2 id={room ? "room-panel-title" : "hall-panel-title"}>
                    {room ? "Room contents" : "Floor plan"}
                  </h2>
                  <p>
                    {room
                      ? room.subtitle
                      : floor.number > 1
                        ? floor.question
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
                  {room && (
                    <div className="room-directions">
                      {partner && (
                        <button
                          onClick={() => {
                            close();
                            visitPartner?.();
                          }}
                          aria-label={"Visit " + partner.title + " room"}
                        >
                          <Glyph kind="right" />
                          Visit {partner.title} room
                        </button>
                      )}
                      <button
                        data-room-doorway
                        onClick={() => {
                          close();
                          walk.approachDoor();
                        }}
                      >
                        <Glyph kind="door" />
                        Walk to the doorway
                      </button>
                    </div>
                  )}
                  {!room && (
                    <button
                      className="change-level"
                      onClick={() => show("lift")}
                    >
                      <Glyph kind="lift" />
                      Choose another floor
                    </button>
                  )}
                </div>
              ) : (
                <div className="directory-interior">
                  <h2 id={room ? "room-panel-title" : "hall-panel-title"}>
                    Walking the {room ? "room" : "floor"}
                  </h2>
                  <p>
                    {room
                      ? "Move between the photographs and texts. Select a work to read. Walk through the marked doorway after the last work to return to the hall, or find the doorway in Room contents."
                      : "Select any photograph in the main hall to enter its room. Use the lift to reach the other floors."}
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
