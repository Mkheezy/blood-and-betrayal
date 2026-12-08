import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { rooms, type Room, type Wing } from "./museum";
import { people } from "./model";

const BAY = 10.5;
const finishes: Record<Wing, string> = {
  Entrance: "#58362e",
  Apartheid: "#534b3d",
  "The transition": "#a8997e",
  "Democratic South Africa": "#343432",
  Remembrance: "#302c29",
};
type Surface = T.MeshBasicMaterial;

function painted(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  paint(c);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
function wallFinish(color: string) {
  return painted(640, 480, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 640, 480);
    const light = c.createRadialGradient(290, 72, 5, 290, 72, 417);
    light.addColorStop(0, "rgba(255,225,185,.38)");
    light.addColorStop(0.5, "rgba(207,175,142,.15)");
    light.addColorStop(1, "rgba(12,10,9,.66)");
    c.fillStyle = light;
    c.fillRect(0, 0, 640, 480);
    let seed = 907;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let n = 0; n < 25000; n++) {
      c.fillStyle =
        rand() > 0.5 ? "rgba(245,230,211,.06)" : "rgba(17,14,12,.09)";
      c.fillRect(
        rand() * 640,
        rand() * 480,
        rand() * 2 + 0.5,
        rand() * 2 + 0.5,
      );
    }
    for (let n = 0; n < 64; n++) {
      c.fillStyle = "rgba(40,27,22,.045)";
      c.fillRect(rand() * 640, 0, rand() * 2 + 0.3, 480);
    }
  });
}

export function mountMuseum(
  host: HTMLDivElement,
  initial: number,
  inspect: (id: string) => void,
) {
  const renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color("#201d19");
  scene.fog = new T.FogExp2("#181713", 0.026);
  const camera = new T.PerspectiveCamera(47, 1, 0.08, 90);
  const geo = new T.BoxGeometry(),
    plane = new T.PlaneGeometry();
  const materials = new Set<T.Material>(),
    textures = new Set<T.Texture>();
  const material = (color: string, map?: T.Texture) => {
    if (map) textures.add(map);
    const m = new T.MeshBasicMaterial({ color, map: map ?? null });
    materials.add(m);
    return m;
  };
  const hardware = (color: string, roughness: number, metalness = 0) => {
    const m = new T.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(m);
    return m;
  };
  const black = material("#181614"),
    iron = hardware("#514e46", 0.65, 0.16),
    oak = hardware("#77513e", 0.53),
    paper = material("#d5cec0"),
    light = material("#fff1d6"),
    plinth = material("#38312b");
  scene.add(new T.HemisphereLight(0xffecd3, 0x403c34, 1.15));
  const key = new T.DirectionalLight(0xffe0bc, 1.9);
  key.position.set(-3, 7, 4);
  scene.add(key);
  const steelEdge = hardware("#9d9284", 0.45, 0.24);
  const glass = material("#645f50");
  const pickable: T.Object3D[] = [];
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  function picked(e: PointerEvent | MouseEvent) {
    const r = host.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      (-(e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray
      .intersectObjects(pickable, false)
      .find((h) => h.object.userData.room === Math.round(progress));
    return hit?.object.userData.plate as string | undefined;
  }
  function onPoint(e: PointerEvent) {
    host.style.cursor = picked(e) ? "zoom-in" : "";
  }
  function onClick(e: MouseEvent) {
    const id = picked(e);
    if (id) inspect(id);
  }
  host.addEventListener("pointermove", onPoint);
  host.addEventListener("click", onClick);
  function box(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
  ) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  function flat(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: Surface,
  ) {
    const o = new T.Mesh(plane, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    parent.add(o);
    return o;
  }
  let disposed = false,
    raf = 0,
    progress = initial;
  const groups: T.Group[] = [];
  const loader = new T.TextureLoader();
  function prepareTexture(url: string, done?: (t: T.Texture) => void) {
    const t = loader.load(url, (t) => {
      if (disposed) return;
      done?.(t);
      draw();
    });
    t.colorSpace = T.SRGBColorSpace;
    textures.add(t);
    return t;
  }
  // A single floor finish combines scanned concrete, the falloff of the track lights
  // and the soft elongated highlights left by the polished sealant.
  const concreteCanvas = document.createElement("canvas");
  concreteCanvas.width = 768;
  concreteCanvas.height = 768;
  const floorMap = new T.CanvasTexture(concreteCanvas);
  floorMap.colorSpace = T.SRGBColorSpace;
  function finishFloor(source?: CanvasImageSource) {
    const c = concreteCanvas.getContext("2d")!;
    c.fillStyle = "#55524a";
    c.fillRect(0, 0, 768, 768);
    if (source) {
      c.save();
      c.globalAlpha = 0.24;
      c.filter = "grayscale(1)";
      c.drawImage(source, 0, 0, 768, 768);
      c.restore();
    }
    function lightPool(
      x: number,
      y: number,
      rx: number,
      ry: number,
      strength: number,
    ) {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, "rgba(240,216,178," + strength + ")");
      gradient.addColorStop(0.5, "rgba(210,183,148," + strength * 0.46 + ")");
      gradient.addColorStop(1, "rgba(210,183,148,0)");
      c.fillStyle = gradient;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    lightPool(550, 500, 175, 190, 0.36);
    lightPool(405, 650, 56, 168, 0.24);
    c.strokeStyle = "rgba(27,25,22,.42)";
    c.lineWidth = 1.4;
    for (let n = 0; n < 5; n++) {
      c.beginPath();
      c.moveTo(n * 192, 0);
      c.lineTo(n * 192, 768);
      c.stroke();
    }
    for (let n = 0; n < 4; n++) {
      c.beginPath();
      c.moveTo(0, n * 256);
      c.lineTo(768, n * 256);
      c.stroke();
    }
    floorMap.needsUpdate = true;
  }
  finishFloor();
  const slab = prepareTexture("/museum/concrete.webp", (t) => {
    if (t.image instanceof HTMLImageElement) finishFloor(t.image);
  });
  slab.wrapS = slab.wrapT = T.RepeatWrapping;
  slab.repeat.set(3, 2);
  const flooring = material("#dfd6c9", floorMap),
    ceiling = hardware("#514d45", 0.87),
    side = material("#4a443b");
  const glowTexture = painted(512, 128, (c) => {
    const grad = c.createRadialGradient(256, 64, 3, 256, 64, 254);
    grad.addColorStop(0, "rgba(255,237,192,.21)");
    grad.addColorStop(1, "rgba(255,237,192,0)");
    c.save();
    c.translate(0, 46);
    c.scale(1, 0.29);
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 128);
    c.restore();
  });
  textures.add(glowTexture);
  const glow = new T.MeshBasicMaterial({
    map: glowTexture,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  materials.add(glow);
  const shade = painted(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 2, 128, 128, 127);
    g.addColorStop(0, "rgba(0,0,0,.67)");
    g.addColorStop(0.45, "rgba(0,0,0,.28)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  textures.add(shade);
  const shadow = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    color: "#252321",
  });
  materials.add(shadow);
  function groundShadow(
    g: T.Group,
    x: number,
    z: number,
    w: number,
    d: number,
  ) {
    const o = new T.Mesh(plane, shadow);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, 0.012, z);
    o.scale.set(w, d, 1);
    g.add(o);
  }
  const photoSurfaces = new Map<string, Surface>();
  const photoFrames: { id: string; surface: Surface; room: number }[] = [];
  const ratios: Record<string, number> = {
    koppie: 553 / 1000,
    funeral: 500 / 341,
    women: 1800 / 1300,
    graves: 1043 / 1600,
    vote: 538 / 800,
    lonmin: 2390 / 1987,
    marikana: 756 / 1119,
    pass: 940 / 692,
    ballot: 1200 / 1600,
    removal: 1800 / 1203,
    prison: 1400 / 931,
  };
  function frame(
    g: T.Group,
    id: string,
    x: number,
    y: number,
    z: number,
    maxW: number,
    maxH: number,
    i: number,
  ) {
    const ratio = ratios[id];
    const w = Math.min(maxW, maxH * ratio),
      h = w / ratio;
    box(g, x + 0.035, y - 0.04, z - 0.015, w + 0.22, h + 0.22, 0.025, plinth);
    box(g, x, y, z + 0.012, w + 0.22, h + 0.22, 0.082, black);
    flat(g, x, y, z + 0.056, w + 0.147, h + 0.147, paper);
    let surface = photoSurfaces.get(id);
    if (!surface) {
      surface = material("#ffffff");
      photoSurfaces.set(id, surface);
    }
    const print = flat(g, x, y, z + 0.06, w, h, surface);
    print.userData = { plate: id, room: i };
    pickable.push(print);
    photoFrames.push({ id, surface, room: i });
    return w;
  }
  function lettering(lines: string[], dark: boolean, size = 54) {
    return material(
      "#ffffff",
      painted(768, 240, (c) => {
        c.fillStyle = dark ? "#25211d" : "#d0c8b8";
        c.fillRect(0, 0, 768, 240);
        c.fillStyle = dark ? "#e4d9c6" : "#2c2720";
        c.textBaseline = "middle";
        c.font = "bold " + size + "px sans-serif";
        c.fillText(lines[0], 30, 82, 708);
        c.font = "28px monospace";
        c.fillText(lines[1] ?? "", 32, 168, 704);
      }),
    );
  }
  const limestone = hardware("#c6b89c", 0.84),
    inset = material("#857763"),
    bronze = hardware("#8b7050", 0.36, 0.54);
  const sky = material("#f1e6cf"),
    marble = material("#bfb39d", floorMap);
  const ringGeometry = new T.TorusGeometry(1, 0.016, 6, 52);
  const domeGeometry = new T.ConeGeometry(3.75, 2.35, 8, 1, true);
  const dome = hardware("#c7bca8", 0.85);
  dome.side = T.DoubleSide;
  dome.flatShading = true;
  function atrium(g: T.Group, i: number) {
    // Deep, splayed limestone piers frame a central aisle under a faceted lantern.
    for (const side of [-1, 1]) {
      const x = side * 5.7;
      box(g, x, 3.85, 0.6, 0.55, 7.7, 0.94, limestone);
      const haunch = box(
        g,
        side * 4.65,
        6.35,
        0.6,
        0.58,
        3.35,
        0.94,
        limestone,
      );
      haunch.rotation.z = side * -0.67;
      box(g, x, 1.1, -2.1, 0.23, 2.23, 4.75, limestone);
      box(g, x, 4.85, -2.12, 0.24, 4.7, 4.75, sky);
      for (const z of [-4.1, -3.1, -2.1, -1.1, -0.1])
        box(g, x - side * 0.14, 4.82, z, 0.05, 4.83, 0.045, bronze);
      for (const y of [3.45, 5.7])
        box(g, x - side * 0.15, y, -2.12, 0.055, 0.047, 4.6, bronze);
    }
    const canopy = new T.Mesh(domeGeometry, dome);
    canopy.position.set(-0.85, 8.0, -0.6);
    canopy.rotation.y = Math.PI / 8;
    g.add(canopy);
    const radius = i === 0 ? 1.68 : 1.12;
    for (const [y, r] of [
      [4.56, radius],
      [4.61, radius * 0.96],
    ]) {
      const ring = new T.Mesh(ringGeometry, y === 4.56 ? bronze : light);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.88, y, -0.35);
      ring.scale.setScalar(r);
      g.add(ring);
    }
    for (const dx of [-0.79, 0.79])
      box(g, -0.88 + dx, 6.33, -0.35, 0.018, 3.48, 0.018, bronze);
    for (const x of [-2.92, -0.32])
      box(g, x, 0.012, 0.15, 0.045, 0.009, BAY, bronze);
    if (i === 0 || i === rooms.length - 1) {
      // Paired stair flights rise along the walls, clear of the accessible route.
      for (const side of [-1, 1])
        for (let n = 0; n < 11; n++) {
          const h = (n + 1) * 0.17;
          box(g, side * 4.91, h / 2, -0.8 - n * 0.33, 1.4, h, 0.34, limestone);
          box(
            g,
            side * 4.91,
            h + 0.008,
            -0.65 - n * 0.33,
            1.36,
            0.016,
            0.026,
            bronze,
          );
        }
    }
  }
  const wallMaterials = new Map<string, Surface>();
  function finish(room: Room) {
    const color =
      room.id === "after"
        ? "#442e2c"
        : room.id === "babita-deokaran"
          ? "#2e2223"
          : finishes[room.wing];
    const cached = wallMaterials.get(color);
    if (cached) return cached;
    const surface = material("#ffffff", wallFinish(color));
    wallMaterials.set(color, surface);
    return surface;
  }
  const deepBronze = hardware("#6a5140", 0.4, 0.55);
  const porticoStone = hardware("#ac9b7f", 0.79);
  function threshold(g: T.Group) {
    // Three stepped architraves open into each historical wing.
    for (let k = 0; k < 3; k++) {
      const x = 4.97 + k * 0.32,
        z = 3.02 - k * 0.45,
        top = 5.17 + k * 0.23;
      for (const sign of [-1, 1]) {
        box(g, sign * x, top / 2, z, 0.33, top, 0.43, porticoStone);
        const bend = box(
          g,
          sign * (x - 0.57),
          top + 0.51,
          z,
          0.35,
          1.66,
          0.43,
          porticoStone,
        );
        bend.rotation.z = sign * 0.82;
      }
      box(g, 0, top + 1.07, z, 2 * x - 2.1, 0.36, 0.43, porticoStone);
    }
  }
  const grille = material(
    "#ffffff",
    painted(256, 48, (c) => {
      c.fillStyle = "#201b18";
      c.fillRect(0, 0, 256, 48);
      for (let x = 0; x < 256; x += 8) {
        c.fillStyle = "#574435";
        c.fillRect(x, 0, 2, 48);
        c.fillStyle = "#30251e";
        c.fillRect(x + 2, 0, 3, 48);
      }
    }),
  );
  const lamp = hardware("#ac956f", 0.32, 0.48);
  const amber = material("#ffe6a7");
  function mountInstallation(g: T.Group, room: Room, i: number) {
    const lines = room.installation!;
    // Documentary labels are original exhibit typography, distinct from archival paper.
    const panel = material(
      "#fff",
      painted(960, 680, (c) => {
        const dark = room.wing !== "The transition";
        c.fillStyle = dark ? "#25231f" : "#d7ceb5";
        c.fillRect(0, 0, 960, 680);
        c.fillStyle = dark ? "#c5a979" : "#51432c";
        c.font = "22px monospace";
        c.fillText(room.wing.toUpperCase(), 54, 70, 850);
        c.fillRect(54, 104, 852, 2);
        c.fillStyle = dark ? "#f2e4c9" : "#252019";
        c.font = "57px Georgia";
        c.fillText(lines[0], 54, 277, 848);
        c.font = "32px Georgia";
        c.fillText(lines[1], 54, 385, 850);
        c.fillText(lines[2], 54, 447, 850);
        c.fillStyle = dark ? "#c5a979" : "#51432c";
        c.fillRect(54, 560, 852, 1);
        c.font = "20px monospace";
        c.fillText(room.date.toUpperCase(), 54, 615, 854);
      }),
    );
    box(g, 2.55, 2.26, 0.12, 4.52, 2.92, 0.16, deepBronze);
    const label = flat(g, 2.55, 2.26, 0.207, 4.37, 2.79, panel);
    label.userData = { room: i, plate: "@record" };
    pickable.push(label);
    // Bronze fins and a deep reveal give each wall case its own physical depth.
    for (const x of [0.16, 4.94]) flat(g, x, 2.26, 0.12, 0.22, 3.15, grille);
  }
  rooms.forEach((room, i) => {
    const g = new T.Group();
    g.position.z = -i * BAY;
    groups.push(g);
    scene.add(g);
    // The aisle is continuous on the left of each freestanding display wall.
    box(g, 0, -0.085, 0.15, 12.2, 0.17, BAY + 0.01, flooring);
    box(g, 0, 8.72, 0.15, 12.2, 0.15, BAY + 0.01, limestone);
    for (const z of [-3.64, -0.15, 3.35])
      box(g, 0, 0.001, z, 12, 0.006, 0.012, inset);
    box(g, -1.64, 0.004, 0.15, 2.55, 0.006, BAY, marble);
    atrium(g, i);
    if (i === 0 || room.wing !== rooms[i - 1].wing) threshold(g);
    box(g, 2.75, 2.2, -0.11, 6.2, 4.4, 0.27, plinth);
    flat(g, 2.75, 2.2, 0.03, 6.2, 4.4, finish(room));
    const joint = material("#4e4038");
    // Cast-concrete panel joints and form-tie recesses give the partitions scale.
    for (const x of [-0.33, 1.21, 2.76, 4.31, 5.83]) {
      flat(g, x, 2.2, 0.035, 0.009, 4.37, joint);
      for (const dy of [0.46, 2.02, 3.58]) {
        const hole = flat(g, x + 0.075, dy, 0.037, 0.018, 0.018, plinth);
        hole.rotation.z = 0.78;
      }
    }
    for (const y of [1.48, 2.96]) flat(g, 2.75, y, 0.036, 6.18, 0.008, joint);
    box(g, 2.76, 0.105, 0.052, 6.21, 0.14, 0.08, black);
    groundShadow(g, 2.7, 0.39, 7, 2);
    // Luminaires and the steel suspension supporting each print.
    for (const x of [0.85, 3.65]) {
      box(g, x, 4.12, 1.22, 0.044, 0.42, 0.044, iron);
      const body = box(g, x, 3.95, 1.2, 0.18, 0.19, 0.38, iron);
      body.rotation.x = -0.55;
      const diffuser = flat(g, x, 3.87, 1.03, 0.13, 0.105, light);
      diffuser.rotation.y = Math.PI;
      diffuser.rotation.x = 0.45;
    }
    box(g, 2.35, 4.37, 1.22, 5.6, 0.075, 0.075, black);
    let left = 2.08;
    if (room.photo) {
      left = room.companion || ratios[room.photo] < 0.9 ? 1.52 : 2.12;
      const w = frame(g, room.photo, left, 2.34, 0.083, 3.74, 2.48, i);
      if (room.companion)
        frame(
          g,
          room.companion,
          Math.max(4.05, left + w / 2 + 0.86),
          2.24,
          0.083,
          1.28,
          room.id === "after" ? 2.15 : 1.65,
          i,
        );
      flat(
        g,
        left - w / 2 + 0.38,
        0.83,
        0.09,
        0.75,
        0.225,
        lettering([room.name.toUpperCase(), "PHOTOGRAPHIC RECORD"], false, 69),
      );
    } else if (room.installation) {
      mountInstallation(g, room, i);
    } else {
      const memorial = material(
        "#ffffff",
        painted(960, 600, (c) => {
          c.fillStyle = "#282725";
          c.fillRect(0, 0, 960, 600);
          c.fillStyle = "#c7bfb0";
          c.font = "24px monospace";
          c.fillText("THE WALL OF NAMES", 42, 58);
          c.fillStyle = "#e7ded0";
          c.font = "46px Georgia";
          people.forEach((p, n) =>
            c.fillText(
              p.name,
              42 + (n % 2) * 463,
              140 +
                Math.floor(n / 2) *
                  Math.min(
                    91,
                    412 / Math.max(1, Math.ceil(people.length / 2) - 1),
                  ),
              430,
            ),
          );
        }),
      );
      box(g, 2.15, 2.3, 0.082, 4.15, 2.66, 0.11, black);
      flat(g, 2.15, 2.3, 0.144, 4.05, 2.55, memorial);
    }
    if (room.id === "after") {
      // Thirty-four illuminated notches along a single rail mark the 34 workers killed on 16 August.
      box(g, 2.03, 0.61, 0.15, 4.56, 0.21, 0.13, deepBronze);
      for (let n = 0; n < 34; n++)
        flat(g, -0.1 + n * 0.129, 0.61, 0.22, 0.017, 0.125, light);
    }
    if (room.id === "babita-deokaran") {
      // Low gallery lights evoke the anniversary vigil without reconstructing it.
      box(g, 2.54, 0.38, 1.08, 4.28, 0.09, 0.64, plinth);
      for (let n = 0; n < 13; n++) {
        const x = 0.63 + n * 0.315,
          z = 1.08 + Math.sin(n * 3.2) * 0.16;
        box(g, x, 0.5, z, 0.076, 0.17, 0.076, lamp);
        box(g, x, 0.6, z, 0.044, 0.046, 0.044, amber);
      }
    }
    if (room.id === "life-esidimeni") {
      for (const [n, name] of ["Joseph Gumede", "Terence Chaba"].entries()) {
        box(g, 1.1 + n * 1.82, 0.69, 1.03, 1.62, 0.54, 0.09, deepBronze);
        flat(
          g,
          1.1 + n * 1.82,
          0.69,
          1.084,
          1.48,
          0.405,
          lettering([name, "IN REMEMBRANCE"], false, 84),
        );
      }
    }
    if (room.id === "sharpeville") {
      // Two bands of quiet side light fall across the cemetery gallery.
      for (const x of [0.46, 4.65]) {
        box(g, x, 2.03, 0.105, 0.08, 3.44, 0.055, black);
        box(g, x, 2.03, 0.142, 0.022, 3.33, 0.012, light);
      }
    }
    if (room.id === "people") {
      for (const x of [-0.19, 4.4]) {
        box(g, x, 2.24, 0.13, 0.11, 3.0, 0.095, black);
        flat(g, x, 2.24, 0.185, 0.022, 2.86, light);
      }
    }
    // A small wall number, bench and lit floor guide repeat at human scale.
    flat(
      g,
      -0.12,
      3.66,
      0.045,
      0.33,
      0.17,
      lettering([String(i + 1).padStart(2, "0"), ""], true, 126),
    );
    if (room.id === "public-record") {
      box(g, 2.14, 0.9, 1.55, 3.15, 0.1, 1.05, oak);
      for (const x of [0.8, 3.47])
        for (const z of [1.15, 1.94])
          box(g, x, 0.43, z, 0.085, 0.86, 0.085, iron);
      for (const x of [1.35, 2.91]) {
        box(g, x, 1.025, 1.56, 0.57, 0.1, 0.38, paper);
        box(g, x, 1.085, 1.56, 0.57, 0.023, 0.38, plinth);
      }
      groundShadow(g, 2.14, 1.61, 4.1, 2.2);
    } else if (room.id === "transition" || room.id === "after") {
      const face = room.id === "after" ? "16 AUGUST 2012" : "APRIL 1994";
      const plaque = new T.Group();
      g.add(plaque);
      plaque.position.set(2.44, 0.98, 1.72);
      plaque.rotation.x = -0.47;
      box(g, 2.44, 0.43, 1.68, 0.16, 0.85, 0.16, iron);
      box(g, 2.44, 0.035, 1.68, 0.66, 0.07, 0.55, black);
      box(plaque, 0, 0, 0, 1.09, 0.56, 0.05, iron);
      flat(
        plaque,
        0,
        0,
        0.035,
        1.02,
        0.48,
        lettering([face, room.name.toUpperCase()], true, 72),
      );
      groundShadow(g, 2.44, 1.72, 1.55, 1.23);
    } else {
      for (const dz of [-0.201, -0.067, 0.067, 0.201])
        box(g, 2.52, 0.49, 2.08 + dz, 2.7, 0.079, 0.122, oak);
      for (const x of [1.52, 3.52])
        box(g, x, 0.425, 2.08, 0.1, 0.07, 0.5, steelEdge);
      for (const x of [1.52, 3.52])
        box(g, x, 0.23, 2.08, 0.105, 0.46, 0.4, iron);
      groundShadow(g, 2.52, 2.16, 3.4, 1.26);
    }
    for (const z of [-3, 1, 4]) {
      box(g, -5.88, 0.22, z, 0.09, 0.08, 0.46, iron);
      box(g, -5.82, 0.23, z, 0.018, 0.032, 0.3, light);
    }
  });
  // An entry bay keeps the ceiling and floor above and beneath the entrance camera.
  box(scene, 0, -0.085, 8.1, 12.2, 0.17, 6, flooring);
  box(scene, 0, 8.72, 8.1, 12.2, 0.15, 6, limestone);
  box(scene, -6, 2.3, 8.1, 0.12, 4.6, 6, side);
  box(scene, 6, 2.3, 8.1, 0.12, 4.6, 6, side);
  box(scene, 0, 4.3, -(rooms.length - 0.5) * BAY, 12, 8.6, 0.4, limestone);
  // A low-resolution planar reflection gives the sealed concrete a soft sheen.
  const reflectionGeometry = new T.PlaneGeometry(12, (rooms.length + 1) * BAY);
  const reflection = new Reflector(reflectionGeometry, {
    textureWidth: 192,
    textureHeight: 96,
    multisample: 0,
    clipBias: 0.003,
    color: 0xbcb8ab,
  });
  const reflectionMaterial = reflection.material as T.ShaderMaterial;
  reflectionMaterial.fragmentShader = reflectionMaterial.fragmentShader.replace(
    "blendOverlay( base.rgb, color ), 1.0",
    "blendOverlay( base.rgb, color ), 0.18",
  );
  reflectionMaterial.transparent = true;
  reflectionMaterial.depthWrite = false;
  reflection.rotation.x = -Math.PI / 2;
  reflection.position.set(0, 0.009, (-(rooms.length - 2) * BAY) / 2);
  scene.add(reflection);
  let mountedPrint: {
    group: T.Group;
    surface: Surface;
    texture: T.Texture;
    print: T.Object3D;
  } | null = null;
  function removePrint() {
    if (!mountedPrint) return;
    const { group, surface, texture, print } = mountedPrint;
    group.removeFromParent();
    pickable.splice(pickable.indexOf(print), 1);
    surface.dispose();
    texture.dispose();
    mountedPrint = null;
  }
  function mountPrint(index: number, image: HTMLImageElement | null) {
    removePrint();
    if (image && image.naturalWidth && groups[index]) {
      const group = new T.Group();
      const texture = new T.Texture(image);
      texture.colorSpace = T.SRGBColorSpace;
      texture.needsUpdate = true;
      const surface = new T.MeshBasicMaterial({ map: texture, fog: false });
      const ratio = image.naturalWidth / image.naturalHeight;
      const width = Math.min(4.94, 3.03 * ratio),
        height = width / ratio;
      groups[index].add(group);
      box(group, 2.53, 2.24, 0.57, 5.91, 3.59, 0.15, black);
      flat(group, 2.23, 2.26, 0.653, width + 0.13, height + 0.13, paper);
      const print = flat(group, 2.23, 2.26, 0.66, width, height, surface);
      print.userData = { room: index, plate: "@wallprint" };
      pickable.push(print);
      mountedPrint = { group, surface, texture, print };
    }
    draw();
  }
  const loaded = new Set<string>();
  function render() {
    raf = 0;
    if (disposed) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (
      renderer.domElement.clientWidth !== w ||
      renderer.domElement.clientHeight !== h ||
      !renderer.domElement.width
    )
      renderer.setSize(w, h);
    const aspect = w / h,
      narrow = w <= 700 || aspect < 1;
    const phase = progress % 1,
      swerve = Math.sin(phase * Math.PI) ** 2;
    camera.aspect = aspect;
    camera.fov = narrow ? 52 : 46;
    camera.updateProjectionMatrix();
    const cz = 7.2 - progress * BAY;
    camera.position.set(
      narrow ? -0.78 - swerve * 1.35 : -1.83 - swerve * 0.6,
      1.6 + swerve * 0.065,
      cz,
    );
    camera.lookAt(
      narrow ? 1.72 - swerve * 1.8 : 0.05 - swerve * 1.55,
      2.56,
      -progress * BAY - 0.15,
    );
    groups.forEach(
      (g, i) =>
        (g.visible =
          i >= Math.floor(progress) - 1 && i <= Math.ceil(progress) + 3),
    );
    for (const f of photoFrames) {
      if (Math.abs(f.room - progress) > 1.2 || loaded.has(f.id)) continue;
      loaded.add(f.id);
      prepareTexture("/media/" + f.id + ".webp", (t) => {
        f.surface.map = t;
        f.surface.needsUpdate = true;
      });
    }
    renderer.render(scene, camera);
    const room = rooms[Math.round(progress)];
    const ready = [room.photo, room.companion].every(
      (id) => !id || photoSurfaces.get(id)?.map,
    );
    host.dataset.ready = ready ? "true" : "false";
  }
  function draw() {
    if (!disposed && !raf) raf = requestAnimationFrame(render);
  }
  host.append(renderer.domElement);
  renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
  const observer = new ResizeObserver(() => {
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
    draw();
  });
  observer.observe(host);
  draw();
  return {
    mountPrint,
    move(p: number) {
      progress = p;
      draw();
    },
    dispose() {
      disposed = true;
      removePrint();
      cancelAnimationFrame(raf);
      observer.disconnect();
      reflection.dispose();
      reflectionGeometry.dispose();
      ringGeometry.dispose();
      domeGeometry.dispose();
      geo.dispose();
      plane.dispose();
      host.removeEventListener("click", onClick);
      host.removeEventListener("pointermove", onPoint);
      host.style.cursor = "";
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      delete host.dataset.ready;
    },
  };
}
