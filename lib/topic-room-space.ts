import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

type Installation = {
  id: string;
  title: string;
  kind: string;
  image?: string;
  body: string;
  caption?: string;
  date?: string;
};
type Chamber = {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  stations: Installation[];
};
type Options = {
  initial: number;
  onInspect: (index: number) => void;
  onExit?: () => void;
  onReady: () => void;
  onPin?: (x: number, y: number, visible: boolean) => void;
};
type Hotspot = { index: number; polygon: [number, number][] };
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const vertex = /* glsl */ `
varying vec3 point;
varying vec3 norm;
#ifdef STONE_FLOOR
uniform mat4 textureMatrix;
varying vec4 reflectUv;
#endif
void main() {
 mat4 objectMatrix = modelMatrix;
 #ifdef USE_INSTANCING
 objectMatrix = modelMatrix * instanceMatrix;
 #endif
 point = (objectMatrix * vec4(position,1.)).xyz;
 norm = normalize(mat3(objectMatrix) * normal);
 #ifdef STONE_FLOOR
 reflectUv = textureMatrix * vec4(position,1.);
 #endif
 gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
}
`;

const fragment = /* glsl */ `
varying vec3 point;
varying vec3 norm;
uniform vec3 color;
uniform float finish;
uniform float roof;
uniform sampler2D stone;
uniform vec3 lamps[LAMPS];
uniform vec3 targets[LAMPS];
#ifdef STONE_FLOOR
uniform sampler2D tDiffuse;
varying vec4 reflectUv;
#endif
float seams(vec2 uv, vec2 tile, float w) {
  vec2 d = abs(fract(uv/tile + .5)-.5)*tile;
  vec2 aa = max(fwidth(uv),vec2(.001));
  vec2 lines = 1.-smoothstep(vec2(w)-aa,vec2(w)+aa,d);
  return max(lines.x,lines.y);
}
void main() {
 vec3 p = point, n = normalize(norm);
 vec2 uv = abs(n.y)>.65 ? p.xz : vec2(dot(p.xz,normalize(vec2(n.z,-n.x)+vec2(.00001))),p.y);
 float large = texture2D(stone,uv*.34).g;
 float small = texture2D(stone,uv*1.83 + .11).r;
 float patina = .64 + .49*large + .19*small;
 vec3 illumination = vec3(.37,.37,.34)*(.80+.21*n.y+.16*n.x) + vec3(.14,.10,.069);
 if(finish<.5){
   patina -= .12*seams(uv+vec2(.33,-.08),vec2(2.10,1.18),.004);
   patina *= mix(.78,1.,smoothstep(.03,.48,p.y));
 }
 if(finish>1.5 && finish<2.5){
   float wood = texture2D(stone,uv*vec2(3.1,.072)).r;
   patina = .47 + .79*wood + .07*sin(uv.x*101.+wood*9.);
 }
 float glass = exp(-pow((p.x+.27*p.z-.32*p.y+.5)/2.68,2.)) * (.6+.4*(1.-smoothstep(-4.,4.,p.z)));
 illumination += vec3(.36,.39,.39) * glass * (.48+.52*max(0.,n.y));
 float opening = p.x+.42*p.z-.59*p.y;
 float daylight = (1.-smoothstep(.81,1.12,abs(opening-.60))) * (1.-smoothstep(2.0,5.,abs(p.z+1.6)));
 float bars = smoothstep(.055,.11,abs(fract((p.z-p.x*.31+.25)/1.11+.5)-.5));
 illumination += vec3(1.35,1.11,.78)*daylight*(.36+.64*bars)*max(0.,dot(n,normalize(vec3(-.53,.80,.29))));
 for(int i=0;i<LAMPS;i++){
   vec3 incoming = lamps[i]-p;
   float distanceSq = dot(incoming,incoming);
   vec3 direction = incoming * inversesqrt(max(.001,distanceSq));
   float cone = dot(-direction,normalize(targets[i]-lamps[i]));
   float incidence = max(0.,dot(n,direction));
   illumination += vec3(1.,.81,.58) * 13.5 * smoothstep(.66,.93,cone) * smoothstep(.57,1.,cone) * incidence/(1.5+.43*distanceSq);
 }
 float lowerCove = exp(-pow((p.y-.85)/.17,2.));
 illumination += vec3(.24,.16,.078)*lowerCove;
 float highCove = exp(-pow((p.y-roof+.29)/.36,2.));
 illumination += vec3(.54,.37,.20)*highCove * (1.-abs(n.y));
 vec3 result = color*illumination*patina;
 #ifdef STONE_FLOOR
 float row = floor((p.z+.37)/1.42);
 vec2 tilePoint=vec2(p.x+mod(row,2.)*.86,p.z+.37);
 float joint = seams(tilePoint,vec2(1.72,1.42),.007);
 float lip = seams(tilePoint+vec2(.010,.004),vec2(1.72,1.42),.003);
 result *= 1.-.37*joint+.09*lip;
 vec2 projected = reflectUv.xy/reflectUv.w + (vec2(large,small)-.46)*vec2(.004,.009);
 vec2 blur = vec2(.008,.014)*(.53+.60*large);
 vec3 env = texture2D(tDiffuse,projected).rgb*.28;
 env += texture2D(tDiffuse,projected+blur).rgb*.18;
 env += texture2D(tDiffuse,projected-blur).rgb*.18;
 env += texture2D(tDiffuse,projected+vec2(blur.x,-blur.y)).rgb*.18;
 env += texture2D(tDiffuse,projected+vec2(-blur.x,blur.y)).rgb*.18;
 float fresnel=pow(1.-abs(normalize(cameraPosition-p).y),2.);
 result += env*(.038+.17*fresnel)*(1.-.45*joint);
 #endif
 gl_FragColor=vec4(result,1.);
 #include <colorspace_fragment>
}
`;

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { c, map };
}
function lines(c: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = [];
  let buffer = "";
  for (const word of text.trim().split(/\s+/)) {
    if (buffer && c.measureText(buffer + " " + word).width > width) {
      result.push(buffer);
      buffer = "";
    }
    buffer += (buffer ? " " : "") + word;
  }
  if (buffer) result.push(buffer);
  return result;
}
function fitText(
  c: CanvasRenderingContext2D,
  text: string,
  font: string,
  size: number,
  width: number,
  maxLines: number,
) {
  let wrapped: string[] = [];
  while (size >= 15) {
    c.font = font.replace("%", String(size));
    wrapped = lines(c, text, width);
    if (wrapped.length <= maxLines) break;
    size -= 3;
  }
  return { wrapped, size };
}
function shortExcerpt(input: string, limit: number) {
  const text = input.trim().replace(/\s+/g, " ");
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const sentence = Math.max(
    cut.lastIndexOf(". "),
    cut.lastIndexOf("? "),
    cut.lastIndexOf("! "),
  );
  if (sentence >= limit * 0.42) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}

export function mountTopicRoom(
  host: HTMLDivElement,
  room: Chamber,
  options: Options,
) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;";
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);
  host.dataset.ready = "false";
  const scene = new T.Scene();
  scene.background = new T.Color("#272821");
  const camera = new T.PerspectiveCamera(55, 1, 0.055, 70);
  camera.rotation.order = "YXZ";
  const mats = new Set<T.Material>(),
    textures = new Set<T.Texture>(),
    geometry = new Set<T.BufferGeometry>();
  const load = new T.TextureLoader();
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    barrel = new T.CylinderGeometry(1, 1, 1, 18);
  [cube, plane, barrel].forEach((g) => geometry.add(g));
  const parts: {
    geometry: T.BufferGeometry;
    material: T.Material;
    matrix: T.Matrix4;
  }[] = [];
  const blockers: T.Object3D[] = [];
  const promises: Promise<unknown>[] = [];
  let raf = 0,
    disposed = false,
    ready = false;
  const finalStop = room.stations.length + 1;
  let exited = false;
  let p = T.MathUtils.clamp(options.initial, 0, finalStop),
    yaw = 0,
    pitch = 0,
    strafe = 0;
  const idHash = Array.from(room.id).reduce(
    (h, c) => (h * 31 + c.charCodeAt(0)) >>> 0,
    17,
  );
  const variant = idHash % 4;
  const accent = new T.Color(room.accent || "#705146");
  const ceilingY = 5.0 + variant * 0.12;
  const sideStart = -1.8 + variant * 0.17;
  const backZ = -4.44 - variant * 0.16;
  const halfBack = 2.62 + variant * 0.13,
    sideX = 5.43 + variant * 0.15;
  const sideBays = Math.max(1, Math.ceil((room.stations.length - 3) / 2));
  const sideSpan = 4.2;
  const endZ = Math.max(15, sideStart + sideBays * sideSpan + 3.8);
  const centerZ = (backZ + endZ) / 2,
    length = endZ - backZ;
  const anchors: T.Group[] = [];
  const lamps: T.Vector3[] = [],
    targets: T.Vector3[] = [];
  const wallSegments: {
    g: T.Group;
    width: number;
    station?: number;
    central?: boolean;
  }[] = [];
  function located(x: number, y: number, z: number, ry = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    return g;
  }
  function wall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    station?: number,
    central = false,
  ) {
    const dx = x2 - x1,
      dz = z2 - z1;
    const g = located((x1 + x2) / 2, 0, (z1 + z2) / 2, Math.atan2(-dz, dx));
    wallSegments.push({ g, width: Math.hypot(dx, dz), station, central });
    if (station !== undefined && station < room.stations.length) {
      anchors[station] = g;
      lamps[station] = g.localToWorld(v(0.13, ceilingY - 0.51, 1.42));
      targets[station] = g.localToWorld(v(0, 1.94, 0.04));
    }
    return g;
  }
  wall(-halfBack, backZ, halfBack, backZ, 0, true);
  wall(-sideX, sideStart, -halfBack, backZ, 1);
  wall(halfBack, backZ, sideX, sideStart, 2);
  for (let j = 0; j < sideBays; j++) {
    const near = sideStart + (j + 1) * sideSpan,
      far = near - sideSpan;
    wall(-sideX, near, -sideX, far, 3 + j * 2);
    wall(sideX, far, sideX, near, 4 + j * 2);
  }
  const after = sideStart + sideBays * sideSpan;
  wall(-sideX, endZ, -sideX, after);
  wall(sideX, after, sideX, endZ);
  const halfDoor = 1.16,
    doorHeight = 2.82;
  wall(sideX, endZ, halfDoor, endZ);
  wall(-halfDoor, endZ, -sideX, endZ);
  if (!lamps.length) {
    lamps.push(v(-1, ceilingY - 0.4, -2));
    targets.push(v(0, 2, backZ));
  }
  lamps.push(v(0, 4.22, endZ - 1.65), v(-1.48, 4.1, endZ + 3.42));
  targets.push(v(0, 2.18, endZ), v(-1.4, 1.63, endZ + 5.65));
  function imageTexture(
    url: string,
    onLoad: (map: T.Texture) => void,
    onError?: () => void,
  ) {
    let resolve!: () => void;
    promises.push(
      new Promise<void>((r) => {
        resolve = r;
      }),
    );
    const texture = load.load(
      url,
      async (data) => {
        try {
          const image = data.image as HTMLImageElement;
          if (typeof image.decode === "function")
            await image.decode().catch(() => {});
          if (!disposed) onLoad(data);
        } finally {
          resolve();
          redraw();
        }
      },
      undefined,
      () => {
        if (!disposed) onError?.();
        resolve();
        redraw();
      },
    );
    textures.add(texture);
    return texture;
  }
  const stone = imageTexture("/museum/concrete.webp", () => {});
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  stone.anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
  const chamberFrag = "#define LAMPS " + lamps.length + "\n" + fragment;
  function uniforms(color: T.ColorRepresentation, finish: number) {
    return {
      color: { value: new T.Color(color) },
      finish: { value: finish },
      roof: { value: ceilingY },
      stone: { value: stone },
      lamps: { value: lamps },
      targets: { value: targets },
    };
  }
  function finish(color: T.ColorRepresentation, kind = 0) {
    const m = new T.ShaderMaterial({
      uniforms: uniforms(color, kind),
      vertexShader: vertex,
      fragmentShader: chamberFrag,
    });
    mats.add(m);
    return m;
  }
  function flat(
    color: T.ColorRepresentation,
    map?: T.Texture,
    transparent = false,
  ) {
    const m = new T.MeshBasicMaterial({
      color,
      map: map ?? null,
      transparent,
      depthWrite: !transparent,
    });
    mats.add(m);
    if (map) textures.add(map);
    return m;
  }
  function solid(
    parent: T.Object3D,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    geo: T.BufferGeometry = cube,
  ) {
    const localMatrix = new T.Matrix4().compose(
      v(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      v(w, h, d),
    );
    parent.updateWorldMatrix(true, false);
    parts.push({
      geometry: geo,
      material,
      matrix: new T.Matrix4().multiplyMatrices(parent.matrixWorld, localMatrix),
    });
  }
  function surface(
    parent: T.Object3D,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) {
    const mesh = new T.Mesh(plane, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    parent.add(mesh);
    return mesh;
  }
  function stroke(
    parent: T.Object3D,
    material: T.Material,
    start: T.Vector3,
    end: T.Vector3,
    radius: number,
  ) {
    const diff = end.clone().sub(start),
      mid = start.clone().add(end).multiplyScalar(0.5);
    const matrix = new T.Matrix4().compose(
      mid,
      new T.Quaternion().setFromUnitVectors(
        v(0, 1, 0),
        diff.clone().normalize(),
      ),
      v(radius, diff.length(), radius),
    );
    parent.updateWorldMatrix(true, false);
    parts.push({
      geometry: barrel,
      material,
      matrix: new T.Matrix4().multiplyMatrices(parent.matrixWorld, matrix),
    });
  }
  const pigment = new T.Color("#5e5b53").lerp(accent, 0.78);
  const plaster = finish(
    new T.Color(["#aaa193", "#9e9e91", "#ac9f90", "#a2a5a0"][variant]).lerp(
      accent,
      0.18,
    ),
  );
  const rear = finish(pigment);
  const reveal = finish("#403b32");
  const casing = finish(
    new T.Color(["#72543d", "#534b40", "#674838", "#595042"][variant]),
    2,
  );
  const paleTimber = finish("#92714b", 2),
    bronze = finish("#846e4b", 3);
  const dark = finish("#252922", 3),
    slate = finish("#55564c"),
    seat = finish(new T.Color("#4e4b41").lerp(accent, 0.28), 3);
  const light = flat("#f4d6a9"),
    skylight = flat("#ecdcc1");
  const floor = new Reflector(
    new T.PlaneGeometry(2 * sideX + 0.5, length + 0.4),
    {
      textureWidth: 320,
      textureHeight: 216,
      multisample: 0,
      clipBias: 0.002,
      shader: {
        uniforms: {
          ...uniforms(["#797668", "#686c62", "#817766", "#6d706a"][variant], 0),
          textureMatrix: { value: new T.Matrix4() },
          tDiffuse: { value: null },
        },
        vertexShader: "#define STONE_FLOOR\n" + vertex,
        fragmentShader: "#define STONE_FLOOR\n" + chamberFrag,
      },
    },
  );
  const fm = floor.material as T.ShaderMaterial;
  fm.uniforms.color.value = new T.Color(
    ["#797668", "#686c62", "#817766", "#6d706a"][variant],
  );
  (fm.uniforms.stone.value as T.Texture).dispose();
  fm.uniforms.stone.value = stone;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, centerZ);
  scene.add(floor);
  geometry.add(floor.geometry);

  wallSegments.forEach(({ g, width, station, central }) => {
    solid(
      g,
      central ? rear : plaster,
      0,
      ceilingY * 0.5,
      -0.16,
      width + 0.025,
      ceilingY,
      0.32,
    );
    solid(
      g,
      variant % 2 === 0 ? casing : slate,
      0,
      0.39,
      0.021,
      width,
      0.78,
      0.063,
    );
    solid(g, dark, 0, 0.052, 0.052, width, 0.1, 0.081);
    solid(g, bronze, 0, 0.795, 0.055, width, 0.024, 0.038);
    solid(g, paleTimber, 0, 0.835, 0.058, width, 0.056, 0.076);
    for (
      let k = -width / 2 + 0.14;
      k < width / 2;
      k += variant % 2 === 0 ? 0.26 : 1.18
    )
      solid(g, reveal, k, 0.43, 0.057, 0.011, 0.65, 0.012);
    solid(g, casing, 0, ceilingY - 0.22, 0.031, width, 0.26, 0.18);
    solid(g, bronze, 0, ceilingY - 0.37, 0.081, width, 0.041, 0.074);
    for (const end of [-1, 1]) {
      solid(
        g,
        casing,
        end * (width / 2 - 0.075),
        ceilingY / 2,
        0.085,
        0.15,
        ceilingY,
        0.23,
      );
      solid(g, bronze, end * (width / 2 - 0.16), 2.73, 0.04, 0.023, 3.7, 0.022);
    }
    if (station !== undefined && station < room.stations.length) {
      const a = v(0.13, ceilingY - 0.51, 1.42),
        b = v(0.12, ceilingY - 0.74, 1.3);
      stroke(g, dark, v(0.13, ceilingY + 0.16, 1.42), a, 0.027);
      stroke(g, dark, a, b, 0.088);
      stroke(g, light, b, b.clone().add(v(0, -0.01, -0.006)), 0.067);
    }
  });
  // A deep central lightwell and the exposed timber coffers establish the scale
  // of the chamber. The pane is set above the surrounding ceiling.
  const wellHalf = 1.08 + variant * 0.1,
    wellZ = -0.45,
    wellLength = 6.55;
  for (const side of [-1, 1]) {
    const brim = (sideX - wellHalf) / 2;
    solid(
      scene,
      slate,
      side * (wellHalf + brim),
      ceilingY + 0.13,
      centerZ,
      brim * 2,
      0.27,
      length + 0.4,
    );
    solid(
      scene,
      casing,
      side * (wellHalf + 0.065),
      ceilingY + 0.19,
      wellZ,
      0.15,
      0.59,
      wellLength + 0.3,
    );
    solid(
      scene,
      bronze,
      side * (wellHalf - 0.035),
      ceilingY + 0.35,
      wellZ,
      0.058,
      0.18,
      wellLength + 0.3,
    );
  }
  solid(
    scene,
    skylight,
    0,
    ceilingY + 0.56,
    wellZ,
    wellHalf * 2 + 0.06,
    0.07,
    wellLength + 0.18,
  );
  for (const end of [-1, 1]) {
    const edge = wellZ + end * wellLength * 0.5;
    const wallZ = end < 0 ? backZ - 0.25 : endZ + 0.25;
    solid(
      scene,
      slate,
      0,
      ceilingY + 0.13,
      (edge + wallZ) / 2,
      2 * wellHalf,
      0.27,
      Math.abs(edge - wallZ),
    );
    solid(
      scene,
      casing,
      0,
      ceilingY + 0.19,
      edge,
      wellHalf * 2 + 0.3,
      0.59,
      0.14,
    );
  }
  for (
    let z = wellZ - wellLength / 2;
    z < wellZ + wellLength / 2 + 0.04;
    z += wellLength / 7
  ) {
    solid(
      scene,
      bronze,
      0,
      ceilingY + 0.4,
      z,
      wellHalf * 2 + 0.03,
      0.15,
      0.046,
    );
  }
  for (let z = backZ + 0.6; z < endZ + 0.04; z += 1.6) {
    for (const side of [-1, 1]) {
      const width = sideX - wellHalf;
      solid(
        scene,
        casing,
        side * (wellHalf + width / 2),
        ceilingY - 0.115,
        z,
        width,
        0.25,
        0.16,
      );
      solid(
        scene,
        bronze,
        side * (wellHalf + width / 2),
        ceilingY - 0.23,
        z,
        width,
        0.027,
        0.085,
      );
      if (variant % 2 === 0)
        solid(
          scene,
          casing,
          side * (wellHalf + width * 0.51),
          ceilingY - 0.03,
          z + 0.79,
          0.086,
          0.11,
          1.55,
        );
    }
  }
  // The opening is cut through the wall. Beyond its jambs lies a short bay of
  // the concrete hall, with its burgundy partition, roof slot and mounted print.
  const doors = located(0, 0, endZ, Math.PI);
  const doorWidth = halfDoor * 2;
  solid(
    doors,
    plaster,
    0,
    (ceilingY + doorHeight) / 2,
    -0.16,
    doorWidth + 0.04,
    ceilingY - doorHeight,
    0.32,
  );
  solid(
    doors,
    casing,
    0,
    doorHeight + 0.055,
    0.035,
    doorWidth + 0.19,
    0.13,
    0.29,
  );
  solid(doors, bronze, 0, doorHeight - 0.02, -0.14, doorWidth, 0.045, 0.45);
  for (const side of [-1, 1]) {
    solid(
      doors,
      casing,
      side * (halfDoor - 0.035),
      doorHeight / 2,
      -0.15,
      0.085,
      doorHeight,
      0.52,
    );
    solid(
      doors,
      bronze,
      side * (halfDoor - 0.074),
      doorHeight / 2,
      0.08,
      0.029,
      doorHeight,
      0.09,
    );
    const leaf = new T.Group();
    leaf.position.set(side * (halfDoor - 0.076), 0, -0.32);
    leaf.rotation.y = -side * 1.46;
    doors.add(leaf);
    solid(leaf, casing, -side * 0.51, 1.37, 0, 1.02, 2.74, 0.068);
    solid(leaf, reveal, -side * 0.51, 1.46, 0.039, 0.86, 2.18, 0.024);
    solid(leaf, bronze, -side * 0.87, 1.21, 0.079, 0.026, 0.41, 0.079);
  }
  solid(doors, bronze, 0, 0.012, -0.065, doorWidth, 0.024, 0.18);
  solid(doors, dark, 0, doorHeight + 0.42, 0.1, 2.4, 0.52, 0.11);
  const signCanvas = canvasTexture(1280, 256);
  signCanvas.c.fillStyle = "#2b302b";
  signCanvas.c.fillRect(0, 0, 1280, 256);
  signCanvas.c.fillStyle = "#fff0d4";
  signCanvas.c.font = "bold 128px Arial, sans-serif";
  signCanvas.c.fillText("MAIN HALL", 64, 174, 939);
  signCanvas.c.strokeStyle = "#f5d6a1";
  signCanvas.c.lineWidth = 12;
  signCanvas.c.lineCap = "square";
  signCanvas.c.beginPath();
  signCanvas.c.moveTo(1117, 188);
  signCanvas.c.lineTo(1117, 72);
  signCanvas.c.moveTo(1067, 121);
  signCanvas.c.lineTo(1117, 68);
  signCanvas.c.lineTo(1167, 121);
  signCanvas.c.stroke();
  const doorSign = surface(
    doors,
    flat("#fff", signCanvas.map),
    0,
    doorHeight + 0.42,
    0.16,
    2.32,
    0.464,
  );
  const hitMaterial = flat("#fff");
  hitMaterial.colorWrite = false;
  hitMaterial.depthWrite = false;
  const doorFace = surface(
    doors,
    hitMaterial,
    0,
    doorHeight / 2,
    0.146,
    doorWidth - 0.085,
    doorHeight,
  );
  const hallLength = 10.6,
    hallWidth = 8.24,
    hallY = 4.68;
  const hallFloor = finish("#69685f"),
    hallWall = finish("#66665e"),
    burgundy = finish("#7b3139");
  solid(
    doors,
    hallFloor,
    0,
    -0.056,
    -hallLength / 2 - 0.2,
    hallWidth,
    0.11,
    hallLength,
  );
  solid(doors, hallWall, 0, hallY / 2, -hallLength, hallWidth, hallY, 0.28);
  for (const side of [-1, 1]) {
    solid(
      doors,
      hallWall,
      (side * hallWidth) / 2,
      hallY / 2,
      -hallLength / 2,
      0.27,
      hallY,
      hallLength,
    );
    solid(
      doors,
      slate,
      side * 2.35,
      hallY + 0.07,
      -hallLength / 2,
      3.56,
      0.18,
      hallLength,
    );
  }
  solid(
    doors,
    skylight,
    0,
    hallY + 0.33,
    -hallLength / 2,
    1.3,
    0.055,
    hallLength,
  );
  for (let bay = 2.2; bay < hallLength; bay += 3.2) {
    solid(doors, hallWall, 0, hallY - 0.18, -bay, hallWidth, 0.31, 0.38);
    for (const side of [-1, 1])
      solid(
        doors,
        hallWall,
        side * (hallWidth / 2 - 0.17),
        hallY / 2,
        -bay,
        0.41,
        hallY,
        0.38,
      );
  }
  const redWing = located(1.83, 0, endZ + 5.26, Math.PI + 0.3);
  solid(redWing, burgundy, 0, 1.72, -0.11, 3.28, 3.44, 0.22);
  const hallMark = canvasTexture(1024, 560);
  hallMark.c.fillStyle = "#e9dcc7";
  hallMark.c.font = "bold 127px Arial,sans-serif";
  hallMark.c.fillText("BLOOD &", 42, 251, 931);
  hallMark.c.fillText("BETRAYAL", 42, 403, 931);
  surface(
    redWing,
    flat("#fff", hallMark.map, true),
    0.42,
    1.89,
    0.009,
    2.02,
    1.1,
  );
  const hallPanel = located(-1.64, 0, endZ + 5.62, Math.PI - 0.21);
  solid(hallPanel, hallWall, 0, 1.79, -0.14, 3.0, 3.58, 0.28);
  const shadow = canvasTexture(512, 220);
  shadow.c.filter = "blur(20px)";
  shadow.c.fillStyle = "rgba(0,0,0,.53)";
  shadow.c.fillRect(55, 56, 402, 105);
  const shadowMat = flat("#ffffff", shadow.map, true);
  function bench(x: number, z: number, angle: number) {
    const g = located(x, 0, z, angle);
    const contact = surface(g, shadowMat, 0.04, 0.012, 0, 3.63, 1.26);
    contact.rotation.x = -Math.PI / 2;
    solid(g, casing, 0, 0.41, 0, 2.88, 0.12, 0.55);
    solid(g, seat, 0, 0.508, 0, 2.77, 0.085, 0.5);
    solid(g, bronze, 0, 0.352, 0, 2.68, 0.03, 0.45);
    for (const side of [-1, 1]) {
      solid(g, casing, side * 0.96, 0.183, 0, 0.19, 0.34, 0.43);
      solid(g, bronze, side * 0.96, 0.035, 0, 0.3, 0.066, 0.5);
    }
  }
  bench(
    variant % 2 === 0 ? -1.73 : 1.83,
    0.85,
    variant % 2 === 0 ? -0.09 : 0.1,
  );
  if (sideBays > 2) bench(-3.22, after - 1.6, Math.PI / 2);
  // The room title is lettering applied to the far wall; the original photographs
  // are independent textures with a physical mount and conservation mat.
  const lettering = canvasTexture(1792, 460);
  const ct = lettering.c;
  ct.textAlign = "center";
  ct.fillStyle = "#efe2cb";
  let header = fitText(
    ct,
    room.title,
    "normal %px Georgia, serif",
    202,
    1664,
    2,
  );
  if (header.wrapped.length > 1)
    header = fitText(ct, room.title, "normal %px Georgia, serif", 143, 1664, 2);
  const height = header.wrapped.length * header.size * 1.05;
  const start = 207 - height * 0.5 + header.size * 0.72;
  header.wrapped.forEach((s, i) =>
    ct.fillText(s, 896, start + i * header.size * 1.05),
  );
  ct.fillStyle = "#cbb593";
  ct.font = "44px monospace";
  const subtitle = shortExcerpt(room.subtitle, 88);
  if (subtitle) ct.fillText(subtitle.toLocaleUpperCase(), 896, 419, 1650);
  ct.fillRect(853, 340, 86, 2);
  const headerFace = surface(
    wallSegments[0].g,
    flat("#fff", lettering.map, true),
    0,
    ceilingY - 1.005,
    0.026,
    5.16,
    1.325,
  );
  headerFace.renderOrder = 1;

  const paper = flat("#d9d5c8"),
    frame = finish("#2a2b26", 2),
    frameEdge = flat("#79705f");
  const displayed: {
    group: T.Group;
    plane: T.Mesh;
    width: number;
    height: number;
    pin: T.Vector3;
    railWidth: number;
  }[] = [];
  const cards: T.Mesh[] = [];
  function createLabel(item: Installation) {
    const { map, c } = canvasTexture(1920, 510);
    c.scale(1.5, 1.5);
    c.fillStyle = "#f1ebdc";
    c.fillRect(0, 0, 1280, 340);
    c.fillStyle = "#544937";
    c.font = "bold 30px Arial,sans-serif";
    c.fillText(
      [item.kind, item.date]
        .filter(Boolean)
        .join("   ·   ")
        .toLocaleUpperCase(),
      42,
      53,
      1196,
    );
    const title = fitText(c, item.title, "bold %px Georgia,serif", 77, 1196, 1);
    c.fillStyle = "#211e19";
    c.fillText(title.wrapped[0], 40, 138, 1198);
    c.fillStyle = "#433a2e";
    c.fillRect(42, 161, 75, 4);
    const original = (item.caption || item.body).trim();
    const sentence = original.match(/^.*?[.!?](?=\s|$)/)?.[0];
    const caption =
      sentence && sentence.length <= 171
        ? sentence
        : shortExcerpt(original, 145);
    const body = fitText(
      c,
      caption,
      "normal %px Arial,sans-serif",
      56,
      1196,
      3,
    );
    c.fillStyle = "#2a2822";
    body.wrapped.forEach((line, i) =>
      c.fillText(
        line,
        41,
        (body.wrapped.length === 3 ? 211 : 228) + i * body.size * 1.0,
        1197,
      ),
    );
    return flat("#fff", map);
  }
  function createInscription(item: Installation) {
    const { map, c } = canvasTexture(1920, 1448);
    c.scale(1.5, 1.5);
    c.fillStyle = "#efe9dc";
    c.fillRect(0, 0, 1280, 965);
    c.fillStyle = "#795335";
    c.font = "bold 34px Arial,sans-serif";
    c.fillText(item.kind.toLocaleUpperCase(), 82, 91, 1110);
    c.fillStyle = "#362d24";
    const title = fitText(
      c,
      item.title,
      "normal %px Georgia,serif",
      92,
      1115,
      2,
    );
    const t0 = 134 + title.size * 0.86;
    title.wrapped.forEach((s, i) =>
      c.fillText(s, 78, t0 + i * title.size * 1.02),
    );
    const rule = t0 + (title.wrapped.length - 1) * title.size * 1.02 + 46;
    c.fillStyle = "#a68a63";
    c.fillRect(80, rule, 92, 4);
    c.fillStyle = "#24221d";
    const excerpt = shortExcerpt(item.body, 238);
    const available = 965 - rule - 102;
    let font = 73,
      paragraph: string[] = [];
    do {
      c.font = font + "px Georgia,serif";
      paragraph = lines(c, excerpt, 1118);
      if (paragraph.length * font * 1.32 <= available) break;
      font -= 1;
    } while (font > 25);
    paragraph.forEach((s, i) =>
      c.fillText(s, 80, rule + 42 + font + i * font * 1.32),
    );
    return flat("#fff", map);
  }
  room.stations.forEach((item, i) => {
    const anchor = anchors[i];
    const mount = new T.Group();
    mount.position.set(0, item.image ? 2.1 : 2.04, 0.18);
    anchor.add(mount);
    const outer = new T.Mesh(cube, frame);
    outer.position.z = -0.035;
    mount.add(outer);
    const lip = new T.Mesh(cube, frameEdge);
    lip.position.z = 0.103;
    mount.add(lip);
    const mat = surface(mount, paper, 0, 0, 0.116, 1, 1);
    const artwork = item.image ? flat("#ffffff") : createInscription(item);
    const face = surface(mount, artwork, 0, 0, 0.121, 1, 1);
    face.userData.index = i;
    // A reading rail projects past the timber and pilasters. The slight tilt
    // keeps its face toward the viewer at standing or seated eye height.
    const rail = new T.Group();
    const railWidth = i === 0 ? 2.82 : 2.61,
      railHeight = (railWidth * 510) / 1920;
    if (item.image) {
      anchor.add(rail);
      const slab = new T.Mesh(cube, bronze);
      slab.scale.set(railWidth + 0.045, railHeight + 0.035, 0.075);
      rail.add(slab);
      const card = surface(
        rail,
        createLabel(item),
        0,
        0,
        0.043,
        railWidth,
        railHeight,
      );
      card.userData.index = i;
      cards.push(card);
      for (const side of [-1, 1]) {
        const cleat = new T.Mesh(cube, dark);
        cleat.position.set(side * railWidth * 0.33, 0, -0.14);
        cleat.scale.set(0.09, 0.1, 0.23);
        rail.add(cleat);
      }
      rail.rotation.x = -0.23;
    }
    const display = {
      group: mount,
      plane: face,
      width: 0,
      height: 0,
      pin: v(),
      railWidth: item.image ? railWidth : 0,
    };
    displayed.push(display);
    function size(aspect: number) {
      const band = i === 0 ? 3.57 : 3.0;
      const maxHeight = i === 0 ? 1.96 : 2.1;
      const h = Math.min(maxHeight, band / aspect),
        w = h * aspect;
      const margin = item.image?.length ? 0.094 : 0.027;
      display.width = w + margin * 2 + 0.108;
      display.height = h + margin * 2 + 0.108;
      face.scale.set(w, h, 1);
      mat.scale.set(w + margin * 2, h + margin * 2, 1);
      outer.scale.set(display.width, display.height, 0.27);
      lip.scale.set(display.width - 0.046, display.height - 0.046, 0.021);
      display.pin.set(w * 0.34, -h * 0.34, 0.14);
      if (item.image)
        rail.position.set(
          0,
          mount.position.y - display.height * 0.5 - 0.07 - railHeight * 0.5,
          0.315,
        );
    }
    size(item.image ? 1.46 : 1280 / 965);
    if (item.image) {
      face.visible = false;
      function missingImage() {
        const replacement = createInscription({
          ...item,
          kind: "Photograph unavailable",
          body: item.caption || item.body,
        });
        face.material = replacement;
        size(1280 / 965);
        face.visible = true;
      }
      imageTexture(
        item.image,
        (tex) => {
          const source = tex.image as HTMLImageElement;
          if (!source.naturalWidth || !source.naturalHeight) {
            missingImage();
            return;
          }
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = Math.min(
            8,
            renderer.capabilities.getMaxAnisotropy(),
          );
          artwork.map = tex;
          artwork.needsUpdate = true;
          size(source.naturalWidth / source.naturalHeight);
          face.visible = true;
        },
        missingImage,
      );
    }
  });
  // The same conservation texture feeds the small print seen through the door.
  // It only becomes visible after the source in this room has decoded.
  if (displayed[0]) {
    const source = displayed[0].plane as T.Mesh<
      T.BufferGeometry,
      T.MeshBasicMaterial
    >;
    const preview = surface(hallPanel, source.material, 0, 1.86, 0.08, 1, 1);
    const backing = new T.Mesh(cube, frame);
    backing.position.set(0, 1.86, 0.04);
    hallPanel.add(backing);
    const trim = surface(hallPanel, paper, 0, 1.86, 0.074, 1, 1);
    function fitPreview() {
      const aspect = source.scale.x / source.scale.y,
        height = Math.min(1.8, 2.3 / aspect);
      preview.visible = source.visible;
      preview.material = source.material;
      preview.scale.set(height * aspect, height, 1);
      trim.scale.set(height * aspect + 0.12, height + 0.12, 1);
      backing.scale.set(height * aspect + 0.2, height + 0.2, 0.059);
    }
    fitPreview();
    promises.push(
      Promise.all(promises).then(() => {
        if (!disposed) fitPreview();
      }),
    );
  }
  const batches = new Map<
    string,
    { geo: T.BufferGeometry; mat: T.Material; matrices: T.Matrix4[] }
  >();
  parts.forEach((part) => {
    const key = part.geometry.uuid + part.material.uuid;
    const batch = batches.get(key) ?? {
      geo: part.geometry,
      mat: part.material,
      matrices: [],
    };
    batch.matrices.push(part.matrix);
    batches.set(key, batch);
  });
  for (const { geo, mat, matrices } of batches.values()) {
    const object = new T.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((matrix, i) => object.setMatrixAt(i, matrix));
    object.computeBoundingSphere();
    scene.add(object);
    blockers.push(object);
  }

  const point = v(),
    eye0 = v(),
    eye1 = v(),
    aim0 = v(),
    aim1 = v(),
    normal = v();
  const hitRay = new T.Raycaster(),
    screenPoint = new T.Vector2();
  const interactive = [
    ...displayed.map((item) => item.plane),
    ...cards,
    doorFace,
    doorSign,
  ];
  const approachFraction = 0.65;
  function approach(eye: T.Vector3, aim: T.Vector3) {
    const horizontal =
      Math.tan(T.MathUtils.degToRad(camera.fov) * 0.5) * camera.aspect;
    const clearance = Math.max(3.85, 1.47 / horizontal);
    eye.set(0, 1.65, endZ - clearance);
    aim.set(0, 1.77, endZ + 0.12);
  }
  function leave() {
    if (exited || disposed || !options.onExit) return;
    exited = true;
    options.onExit();
  }
  function stop(index: number, eye: T.Vector3, aim: T.Vector3) {
    const halfTan = Math.tan(T.MathUtils.degToRad(camera.fov) * 0.5);
    if (index === 0) {
      const setback = Math.max(8.9, 4.94 / (camera.aspect * halfTan));
      eye.set(0.035, 1.73, Math.min(endZ - 0.59, backZ + setback));
      aim.set(0, 2.32, backZ + 0.5);
      return;
    }
    if (index === finalStop) {
      eye.set(0, 1.65, endZ + 0.002);
      aim.set(0, 1.82, endZ + 5.78);
      return;
    }
    const item = displayed[index - 1];
    const distance = Math.min(
      8.82,
      Math.max(
        item.railWidth ? 3.9 : 3.26,
        (Math.max(item.width, item.railWidth) * 0.51 + 0.22) /
          (camera.aspect * halfTan),
      ),
    );
    eye.set(0, 1.65, distance);
    aim.set(0, item.railWidth ? 1.7 : 1.96, 0.05);
    anchors[index - 1].localToWorld(eye);
    anchors[index - 1].localToWorld(aim);
  }
  function projectedPin() {
    if (!options.onPin) return;
    const it = displayed[Math.max(0, Math.round(p) - 1)];
    if (!it || !it.plane.visible) {
      options.onPin(0, 0, false);
      return;
    }
    point.copy(it.pin);
    it.group.localToWorld(point);
    const front =
      normal
        .set(0, 0, 1)
        .transformDirection(it.group.matrixWorld)
        .dot(aim0.copy(camera.position).sub(point)) > 0;
    point.project(camera);
    options.onPin(
      (1 + point.x) / 2,
      (1 - point.y) / 2,
      front &&
        point.z < 1 &&
        point.z > -1 &&
        Math.abs(point.x) < 0.99 &&
        Math.abs(point.y) < 0.99,
    );
  }
  function render() {
    raf = 0;
    if (disposed || !host.clientWidth || !host.clientHeight) return;
    const from = Math.floor(p),
      to = Math.min(finalStop, from + 1);
    let t = p - from;
    stop(from, eye0, aim0);
    stop(to, eye1, aim1);
    if (from === room.stations.length && to === finalStop) {
      if (t <= approachFraction) {
        approach(eye1, aim1);
        t /= approachFraction;
      } else {
        approach(eye0, aim0);
        t = (t - approachFraction) / (1 - approachFraction);
      }
    }
    const s = t * t * (3 - 2 * t);
    camera.position.lerpVectors(eye0, eye1, t);
    if (!from && to !== finalStop)
      camera.position.x +=
        (variant % 2 === 0 ? 0.54 : -0.54) * Math.sin(Math.PI * t);
    const angleA = Math.atan2(eye0.x - aim0.x, eye0.z - aim0.z);
    const angleB = Math.atan2(eye1.x - aim1.x, eye1.z - aim1.z);
    const pitchA = Math.atan2(
      aim0.y - eye0.y,
      Math.hypot(eye0.x - aim0.x, eye0.z - aim0.z),
    );
    const pitchB = Math.atan2(
      aim1.y - eye1.y,
      Math.hypot(eye1.x - aim1.x, eye1.z - aim1.z),
    );
    const rotation =
      angleA +
      Math.atan2(Math.sin(angleB - angleA), Math.cos(angleB - angleA)) * s;
    camera.rotation.set(
      T.MathUtils.lerp(pitchA, pitchB, s) + pitch,
      rotation + yaw,
      0,
      "YXZ",
    );
    camera.translateX(
      strafe *
        (1 -
          T.MathUtils.smoothstep(
            p,
            room.stations.length + 0.22,
            finalStop - 0.03,
          )),
    );
    camera.position.x = T.MathUtils.clamp(
      camera.position.x,
      -sideX + 0.3,
      sideX - 0.3,
    );
    camera.position.z = T.MathUtils.clamp(
      camera.position.z,
      backZ + 0.3,
      endZ + 0.004,
    );
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    projectedPin();
    if (ready && p >= finalStop) leave();
  }
  function redraw() {
    if (!raf && !disposed) raf = requestAnimationFrame(render);
  }
  const size = new T.Vector2();
  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.fov = T.MathUtils.lerp(
      68,
      55,
      T.MathUtils.smoothstep(camera.aspect, 0.47, 1.46),
    );
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    redraw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  let gesture: { id: number; x: number; y: number; drag: boolean } | null =
    null;
  function down(e: PointerEvent) {
    if (e.isPrimary && e.button === 0)
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
  }
  function moved(e: PointerEvent) {
    if (
      gesture?.id === e.pointerId &&
      Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 7
    )
      gesture.drag = true;
  }
  function cancel() {
    gesture = null;
  }
  function up(e: PointerEvent) {
    if (!gesture || e.pointerId !== gesture.id) return;
    moved(e);
    const clicked = !gesture.drag;
    gesture = null;
    if (!clicked) return;
    const bounds = host.getBoundingClientRect();
    screenPoint.set(
      ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((e.clientY - bounds.top) / bounds.height) * 2,
    );
    hitRay.setFromCamera(screenPoint, camera);
    hitRay.far = Infinity;
    const hit = hitRay
      .intersectObjects(interactive, false)
      .find((h) => h.object.visible);
    if (!hit) return;
    hitRay.far = Math.max(0.001, hit.distance - 0.012);
    const clear = !hitRay.intersectObjects(blockers, false).length;
    hitRay.far = Infinity;
    if (!clear) return;
    if (hit.object === doorFace || hit.object === doorSign) leave();
    else options.onInspect(hit.object.userData.index as number);
  }
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", moved);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", cancel);
  function syncProjection() {
    renderer.getSize(size);
    if (size.x !== host.clientWidth || size.y !== host.clientHeight) resize();
    if (raf) {
      cancelAnimationFrame(raf);
      render();
    }
  }
  function projectInstallations(meshes: T.Mesh[]): Hotspot[] {
    if (disposed) return [];
    syncProjection();
    const hits: (Hotspot & { distance: number })[] = [];
    const ray = new T.Raycaster();
    meshes.forEach((mesh) => {
      const index = mesh.userData.index as number;
      if (!mesh.visible) return;
      const center = mesh.getWorldPosition(v()),
        toEye = camera.position.clone().sub(center);
      if (
        normal.set(0, 0, 1).transformDirection(mesh.matrixWorld).dot(toEye) <=
          0 ||
        center.clone().applyMatrix4(camera.matrixWorldInverse).z >= -0.055
      )
        return;
      const corners = [
        [-0.5, 0.5],
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, -0.5],
      ].map(([x, y]) => mesh.localToWorld(v(x, y, 0)));
      const screen = corners.map((c) => c.clone().project(camera));
      if (
        screen.every((c) => c.x < -1) ||
        screen.every((c) => c.x > 1) ||
        screen.every((c) => c.y < -1) ||
        screen.every((c) => c.y > 1) ||
        screen.every((c) => c.z > 1)
      )
        return;
      if (
        ![center, ...corners].some((c) => {
          const direction = c.clone().sub(camera.position);
          ray.far = direction.length() - 0.012;
          ray.set(camera.position, direction.normalize());
          return !ray.intersectObjects(blockers, false).length;
        })
      )
        return;
      hits.push({
        index,
        polygon: screen.map((c) => [(c.x + 1) / 2, (1 - c.y) / 2]),
        distance: toEye.lengthSq(),
      });
    });
    return hits
      .sort((a, b) => a.distance - b.distance)
      .map(({ index, polygon }) => ({ index, polygon }));
  }
  function getDoorHotspot(): { polygon: [number, number][] } | null {
    if (disposed) return null;
    syncProjection();
    doorFace.updateWorldMatrix(true, false);
    const center = doorFace.getWorldPosition(v());
    if (
      v(0, 0, 1)
        .transformDirection(doorFace.matrixWorld)
        .dot(camera.position.clone().sub(center)) <= 0
    )
      return null;
    const corners = [
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, -0.5],
      [-0.5, -0.5],
    ].map(([x, y]) => doorFace.localToWorld(v(x, y, 0)));
    const ray = new T.Raycaster();
    if (
      ![center, ...corners].some((c) => {
        const d = c.clone().sub(camera.position);
        ray.far = d.length() - 0.015;
        ray.set(camera.position, d.normalize());
        return !ray.intersectObjects(blockers, false).length;
      })
    )
      return null;
    // Clip the physical doorway to the viewing frustum before converting from
    // homogeneous coordinates. A doorway at the edge of a phone can be part-visible.
    const worldToClip = new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    let polygon = corners.map((c) =>
      new T.Vector4(c.x, c.y, c.z, 1).applyMatrix4(worldToClip),
    );
    for (const axis of ["x", "y", "z"] as const) {
      for (const sign of [-1, 1]) {
        const next: T.Vector4[] = [];
        polygon.forEach((a, i) => {
          const b = polygon[(i + 1) % polygon.length];
          const da = a.w + sign * a[axis],
            db = b.w + sign * b[axis];
          if (da >= 0) next.push(a);
          if (da < 0 !== db < 0) next.push(a.clone().lerp(b, da / (da - db)));
        });
        polygon = next;
        if (polygon.length < 3) return null;
      }
    }
    return {
      polygon: polygon.map((c) => [
        T.MathUtils.clamp((c.x / c.w + 1) * 0.5, 0, 1),
        T.MathUtils.clamp((1 - c.y / c.w) * 0.5, 0, 1),
      ]),
    };
  }
  resize();
  Promise.all(promises).then(() => {
    if (ready || disposed) return;
    if (raf) cancelAnimationFrame(raf);
    render();
    ready = true;
    host.dataset.ready = "true";
    renderer.domElement.dataset.ready = "true";
    options.onReady();
    if (p >= finalStop) leave();
  });
  return {
    getHotspots: () =>
      projectInstallations(displayed.map((item) => item.plane)),
    getPlaqueHotspots: () => projectInstallations(cards),
    getDoorHotspot,
    move(progress: number, lookYaw: number, lookPitch: number, lateral = 0) {
      const next = T.MathUtils.clamp(progress, 0, finalStop),
        vertical = T.MathUtils.clamp(lookPitch, -1.26, 1.26);
      if (
        p === next &&
        yaw === lookYaw &&
        pitch === vertical &&
        strafe === lateral
      )
        return;
      p = next;
      yaw = lookYaw;
      pitch = vertical;
      strafe = lateral;
      redraw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", moved);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", cancel);
      floor.dispose();
      for (const object of blockers)
        if (object instanceof T.InstancedMesh) object.dispose();
      geometry.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.forEach((tex) => tex.dispose());
      renderer.domElement.remove();
      renderer.dispose();
      renderer.forceContextLoss();
      delete host.dataset.ready;
    },
  };
}
