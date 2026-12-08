"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MuseumFloorData } from "@/lib/museum-floors";
import { entranceFragment } from "@/lib/museum-location";
import type { TourWork } from "@/lib/tour";
import type { TopicRoom } from "@/lib/topic-rooms";
import type { mountTourSpace } from "@/lib/tour-space";
type Engine = Pick<ReturnType<typeof mountTourSpace>, "move" | "dispose"> & {
  getPlaqueHotspots?: () => unknown;
  getDoorHotspot?: () => unknown;
  getLiftHotspots?: () => unknown;
  getHotspots?: ReturnType<typeof mountTourSpace>["getHotspots"];
};
type FloorArgs = {
  works: TourWork[];
  floor: MuseumFloorData;
  onDoor: () => void;
  onLift: () => void;
  onPlaque: (index: number) => void;
  room?: TopicRoom;
  inactive: boolean;
  modalOpen: boolean;
  onSelect: (i: number) => void;
  onShortcut: (key: string) => void;
};
const limit = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
const aliases: Record<string, string> = {
  after: "marikana",
  "life-esidimeni": "esidimeni",
  "babita-deokaran": "deokaran",
  feesmustfall: "fees-must-fall",
  opening: "entrance",
  before: "entrance",
};
export function useMuseumWalk({
  works,
  floor,
  onDoor,
  onLift,
  onPlaque,
  room,
  inactive,
  modalOpen,
  onSelect,
  onShortcut,
}: FloorArgs) {
  const count = (room ? room.stations.length : works.length) + 1;
  const level = floor.number;
  const callbacks = useRef({
    onSelect,
    onShortcut,
    modalOpen,
    inactive,
    onDoor,
    onLift,
    onPlaque,
  });
  useEffect(() => {
    callbacks.current = {
      onSelect,
      onShortcut,
      modalOpen,
      inactive,
      onDoor,
      onLift,
      onPlaque,
    };
  }, [onSelect, onShortcut, modalOpen, inactive, onDoor, onLift, onPlaque]);
  const [stop, setStop] = useState(0);
  const [mode, setMode] = useState<"pending" | "walk" | "still">("pending");
  const [still, setStill] = useState(false);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [walked, setWalked] = useState(false);
  const frame = useRef(0),
    lens = useRef({ p: 0, to: 0, yaw: 0, pitch: 0, side: 0 });
  const current = useRef(0),
    modeRef = useRef(mode);
  const world = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    marker = useRef<HTMLButtonElement>(null),
    scene = useRef<Engine | null>(null);
  const reduced = useRef(false);
  const held = useRef(new Set<string>());
  const touch = useRef<{ x: number; y: number; id: number } | null>(null);
  const wake = useRef<() => void>(() => {});
  const commitStop = useCallback(
    (index: number, updateUrl = true) => {
      if (current.current === index) return;
      current.current = index;
      setStop(index);
      if (index) setWalked(true);
      if (updateUrl && !room && !callbacks.current.inactive)
        history.replaceState(
          null,
          "",
          "#" +
            (index > works.length
              ? "floor/" + level + "/lift"
              : index
                ? works[index - 1].id
                : entranceFragment(level)),
        );
    },
    [works, room, level],
  );
  const go = useCallback(
    (position: number, instant = false, writeUrl = true) => {
      const l = lens.current;
      l.to = limit(position, 0, count);
      l.yaw = 0;
      l.pitch = 0;
      l.side = 0;
      if (instant || reduced.current || modeRef.current !== "walk") {
        l.p = l.to;
        if (room && l.p === count && modeRef.current !== "walk") {
          callbacks.current.onDoor();
          return;
        }
        commitStop(Math.round(l.p), writeUrl);
        scene.current?.move(l.p, 0, 0, 0);
      }
      wake.current();
    },
    [commitStop, count, room],
  );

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
    function hash(initial = false) {
      if (room) return;
      const fragment = location.hash.slice(1);
      let id = aliases[fragment] ?? fragment;
      if (fragment.startsWith("room/")) {
        if (!initial) return;
        id = fragment.split("/")[1];
      }
      const n =
        id === "floor/" + level + "/lift"
          ? count
          : works.findIndex((w) => w.id === id) + 1;
      if (current.current !== n) go(n, true, false);
    }
    const onHash = () => hash();
    hash(true);
    const fullscreen = () => setFull(!!document.fullscreenElement);
    setCanFull(!!document.fullscreenEnabled);
    fullscreen();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("tour-motion", sync);
    document.addEventListener("fullscreenchange", fullscreen);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("tour-motion", sync);
      media.removeEventListener("change", sync);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [works, go, room, level, count]);

  useEffect(() => {
    modeRef.current = mode;
    if (inactive || mode !== "walk" || !world.current) return;
    const host = world.current;
    let alive = true;
    const options = {
      initial: lens.current.p,
      floorNumber: level,
      floorTitle: floor.title,
      onExit: () => callbacks.current.onDoor(),
      onLift: () => callbacks.current.onLift(),
      onPlaque: (index: number) => callbacks.current.onPlaque(index),
      onReady: () => {
        if (alive) host.dataset.ready = "true";
      },
      onInspect: (index: number) => callbacks.current.onSelect(index),
      onPin: (x: number, y: number, visible: boolean) => {
        const pin = marker.current;
        if (!pin) return;
        pin.style.setProperty("--pin-x", x * 100 + "%");
        pin.style.setProperty("--pin-y", y * 100 + "%");
        pin.dataset.visible = String(
          visible && x > 0.04 && x < 0.96 && y > 0.05 && y < 0.9,
        );
      },
    };
    function lost(e: Event) {
      e.preventDefault();
      setMode("still");
    }
    function snapshot() {
      host.dataset.plaques = JSON.stringify(
        scene.current?.getPlaqueHotspots?.() || [],
      );
      host.dataset.door = JSON.stringify(
        scene.current?.getDoorHotspot?.() ?? null,
      );
      host.dataset.lift = JSON.stringify(
        scene.current?.getLiftHotspots?.() || [],
      );
      host.dataset.hotspots = JSON.stringify(
        scene.current?.getHotspots?.() || [],
      );
    }
    host.addEventListener("webglcontextlost", lost, true);
    host.addEventListener("tour-snapshot", snapshot);
    async function mount() {
      try {
        if (room) {
          const { mountTopicRoom } = await import("@/lib/topic-room-space");
          if (!alive) return;
          scene.current = mountTopicRoom(host, room, options);
        } else {
          const { mountTourSpace } = await import("@/lib/tour-space");
          if (!alive) return;
          scene.current = mountTourSpace(host, works, options);
        }
        const l = lens.current;
        scene.current.move(l.p, l.yaw, l.pitch, l.side);
      } catch {
        if (alive) setMode("still");
      }
    }
    void mount();
    return () => {
      alive = false;
      host.removeEventListener("tour-snapshot", snapshot);
      host.removeEventListener("webglcontextlost", lost, true);
      scene.current?.dispose();
      scene.current = null;
      delete host.dataset.ready;
    };
  }, [room, works, mode, inactive, level, floor.title]);
  useEffect(() => {
    if (inactive) return;
    let last = 0;
    const tick = (time: number) => {
      frame.current = 0;
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
      last = time;
      const l = lens.current,
        keys = held.current;
      if (!callbacks.current.modalOpen && !callbacks.current.inactive) {
        if (keys.has("w") || keys.has("arrowup")) l.to += dt * 0.83;
        if (keys.has("s") || keys.has("arrowdown")) l.to -= dt * 0.83;
        if (keys.has("a")) l.side -= dt * 1.8;
        if (keys.has("d")) l.side += dt * 1.8;
        if (keys.has("arrowleft")) l.yaw += dt * 1.24;
        if (keys.has("arrowright")) l.yaw -= dt * 1.24;
        l.side = limit(l.side, -1.8, 1.8);
        l.to = limit(l.to, 0, count);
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
        document.querySelector("dialog[open]") ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "?" || k === "m" || (room && k === "escape")) {
        e.preventDefault();
        callbacks.current.onShortcut(k);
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
          step(k === "w" || k === "arrowup" ? 1 : -1);
        return;
      }
      if (!e.repeat && ["w", "arrowup", "s", "arrowdown"].includes(k))
        lens.current.to = limit(
          lens.current.to + (k === "w" || k === "arrowup" ? 0.14 : -0.14),
          0,
          count,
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
      if (callbacks.current.modalOpen || e.ctrlKey) return;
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
          step(Math.sign(discreteWheel));
          discreteWheel = 0;
          previousStep = performance.now();
        }
      } else {
        lens.current.to = limit(
          lens.current.to + limit(dy, -600, 600) * 0.00165,
          0,
          count,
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
  }, [commitStop, go, count, inactive, room]);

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
    if (e.pointerType === "touch") l.to = limit(l.to - dy * 0.0032, 0, count);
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
      step(Math.sign(t.y - e.clientY));
    touch.current = null;
  }
  function step(direction: number) {
    const next = Math.round(lens.current.to) + direction;
    if (room && direction > 0 && next === count) go(count - 0.35);
    else go(next);
  }
  const forward = () => step(1);
  const approachDoor = () => {
    freeze();
    go(count - 0.35, true);
  };
  function throughDoor() {
    if (modeRef.current !== "walk" || !scene.current) {
      callbacks.current.onDoor();
      return;
    }
    go(count);
  }
  function freeze() {
    held.current.clear();
    lens.current.to = lens.current.p;
    touch.current = null;
  }
  useEffect(() => {
    if (modalOpen || inactive) freeze();
  }, [inactive, modalOpen]);
  return {
    stage,
    world,
    marker,
    mode,
    stop,
    walked,
    full,
    canFull,
    go,
    forward,
    approachDoor,
    throughDoor,
    back: () => go(Math.round(lens.current.to) - 1),
    fullscreen,
    motion,
    freeze,
    pointerDown,
    pointerMove,
    pointerEnd,
    cancelPointer: () => {
      touch.current = null;
    },
  };
}
