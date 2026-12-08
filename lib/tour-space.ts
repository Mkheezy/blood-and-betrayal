import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Work = {
  id: string;
  title: string;
  date: string;
  image: string;
  caption: string;
};
type TourOptions = {
  initial: number;
  onReady: () => void;
  onInspect: (index: number) => void;
  onPin?: (x: number, y: number, visible: boolean) => void;
};
const BAY = 7.4;
const FIRST_Z = 2.8;
const HALF_WIDTH = 5.95;
const vertex = /* glsl */ `
varying vec3 worldPoint;
varying vec3 worldNormal;
#ifdef POLISHED_FLOOR
  uniform mat4 textureMatrix;
  varying vec4 reflectionUv;
#endif
void main() {
  worldPoint = (modelMatrix * vec4(position, 1.)).xyz;
  worldNormal = normalize(mat3(modelMatrix) * normal);
  #ifdef POLISHED_FLOOR
    reflectionUv = textureMatrix * vec4(position, 1.);
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.);
}
`;

// Architectural lighting is registered in world space so daylight and spotlight
// falloff follow each solid, including the floor beneath the work.
const fragment = /* glsl */ `
uniform sampler2D concrete;
uniform vec3 pigment;
uniform float finish;
uniform float exhibitCount;
uniform float bay;
uniform float startZ;
varying vec3 worldPoint;
varying vec3 worldNormal;
#ifdef POLISHED_FLOOR
  uniform sampler2D tDiffuse;
  varying vec4 reflectionUv;
#endif
float edge(vec2 cell, vec2 interval, float width) {
  vec2 dist = abs(fract(cell / interval + .5) - .5) * interval;
  vec2 aa = max(fwidth(cell), vec2(.001));
  vec2 line = 1. - smoothstep(vec2(width) - aa, vec2(width) + aa, dist);
  return max(line.x, line.y);
}
float hash2(vec2 p) { return fract(sin(dot(p,vec2(43.73,17.83))) * 27437.27); }
vec3 spot(vec3 p, vec3 n, vec3 target, vec3 outward) {
  vec3 lamp = target + outward * 1.68 + vec3(0.,2.36,0.);
  vec3 fromLamp = p - lamp;
  float d = length(fromLamp);
  float aim = dot(normalize(fromLamp), normalize(target - lamp));
  float cone = smoothstep(.68,.945,aim) * smoothstep(.57,1.,aim);
  return vec3(1.,.78,.52) * 13. * cone * max(.0,dot(n,-fromLamp / d)) / (1.1 + .35 * d * d);
}
// Project the casting surface back to the clerestory. The two gallery wings
// interrupt the sunlight where they meet the floor.
float wallShadow(vec3 p, vec3 wall, vec2 normal, float halfWidth, float height) {
  vec3 source = normalize(vec3(-.64,.8,.32));
  float t = dot(wall.xz - p.xz,normal)/dot(source.xz,normal);
  vec3 hit = p + source*t;
  float width = abs(dot(hit.xz-wall.xz,vec2(normal.y,-normal.x)));
  float penumbra = .08 + .04*max(0.,t);
  return smoothstep(-.02,.20,t) * (1.-smoothstep(halfWidth-penumbra,halfWidth+penumbra,width))
    * (1.-smoothstep(height-penumbra,height+penumbra,hit.y));
}
void main() {
  vec3 p = worldPoint;
  vec3 n = normalize(worldNormal);
  vec3 a = abs(n);
  vec2 uv = a.y > .70 ? p.xz : (a.x > .9 ? p.zy : vec2(dot(p.xz,normalize(vec2(n.z,-n.x) + vec2(.000001))),p.y));
  float grain = texture2D(concrete, uv * .245).g;
  float detail = texture2D(concrete, uv * 1.11 + vec2(.34,.12)).r;
  vec3 base = pigment;
  float vertical = 1. - a.y;
  float shade = .86 + .16 * grain + .10 * detail;
  if (finish < 3.5) {
    shade = .54 + .71 * grain + .19 * detail;
    vec2 form = vec2(2.62,1.12);
    float joints = edge(uv + vec2(.28,.01), form, .006);
    float offsetJoint = edge(uv + vec2(.268,.002), form, .002);
    vec2 tie = mod(uv + vec2(.42,.19),vec2(1.31,1.12)) - vec2(.655,.56);
    float hole = (1. - smoothstep(.012,.021 + fwidth(uv.x),length(tie))) * vertical;
    float panel = hash2(floor((uv + vec2(.28,.01)) / form));
    shade += (.095 * panel - .23 * joints + .065 * offsetJoint - .44 * hole) * (finish > .5 ? .48 : 1.);
    float leak = texture2D(concrete,vec2(uv.x * .68,uv.y * .028)).r;
    shade += vertical * (leak - .48) * .32;
    shade *= mix(.69,1.,smoothstep(0.,.46,p.y)) * (1. - .10 * exp(-abs(p.y-5.4)*3.));
  }
  if (finish > 3.5 && finish < 4.5) {
    float grainWood = texture2D(concrete,uv * vec2(2.,.075)).r;
    shade = .51 + .68 * grainWood + .06 * sin(uv.x * 92. + grainWood * 8.);
  }
  vec3 light = vec3(.235,.267,.29) * (.83 + .33 * n.y + .25 * n.x + .17 * n.z);
  light += vec3(.17,.142,.109) * (.77 + .25 * n.z);
  float daylightCoord = p.z + p.x * .67 - p.y * .49;
  float aperture = abs(mod(daylightCoord + .6,bay) - bay*.5);
  float sun = 1. - smoothstep(.53,.87,aperture);
  float mullion = abs(mod(daylightCoord + .6,bay) - bay*.5 + .16);
  sun *= .50 + .50 * smoothstep(.025,.095,mullion);
  #ifdef POLISHED_FLOOR
    float wing = clamp(floor((startZ-p.z)/bay+.5),0.,max(0.,exhibitCount-1.));
    float handed = mod(wing,2.) < .5 ? 1. : -1.;
    float blockage = wallShadow(p,vec3(handed*3.52,0.,startZ-wing*bay),vec2(-handed*.652,.758),2.27,4.14);
    blockage = max(blockage,wallShadow(p,vec3(-3.32,0.,2.86),vec2(.45,.893),2.59,4.40));
    sun *= 1.-blockage*.94;
    light *= 1.-blockage*.10;
  #endif
  float sideFalloff = smoothstep(-6.4,-4.7,p.x) * (1.-smoothstep(1.,6.2,p.x));
  light += vec3(1.55,1.16,.76) * sun * sideFalloff * max(.0,dot(n,normalize(vec3(-.6,.82,.27))));
  float wash = exp(-pow((p.x + 3.45 - .22 * p.y) / 2.,2.));
  light += vec3(.20,.23,.24) * wash * (.42+.58*max(0.,n.y));
  float i = clamp(floor((startZ - p.z) / bay + .5), 0., max(0.,exhibitCount-1.));
  float side = mod(i,2.) < .5 ? 1. : -1.;
  vec3 outward = vec3(-side * .652,0.,.758);
  vec3 target = vec3(side * 3.52,2.06,startZ - i * bay);
  light += spot(p,n,target,outward);
  light += spot(p,n,vec3(-3.32,2.08,2.86),vec3(.45,0.,.893)) * .38;
  #ifdef POLISHED_FLOOR
    float grout = edge(uv + vec2(.27,.11),vec2(1.74,2.43),.008);
    float lip = edge(uv + vec2(.26,.102),vec2(1.74,2.43),.003);
    float slab = hash2(floor((uv + vec2(.27,.11))/vec2(1.74,2.43)));
    shade = (.65+.49*grain+.20*detail+.085*slab) * (1. - .37*grout + .10*lip);
    vec2 delta = p.xz - target.xz;
    float along = dot(delta,vec2(outward.z,-outward.x));
    float behind = dot(delta,outward.xz);
    float footprint = length(vec2(max(abs(along)-2.15,0.), max(abs(behind+.14)-.20,0.)));
    float contact = mix(.42,1.,smoothstep(0.,.69,footprint));
    vec2 titleOffset = p.xz-vec2(-3.32,2.86);
    float entryEdge = length(vec2(max(abs(dot(titleOffset,vec2(.893,-.45)))-2.58,0.),
      max(abs(dot(titleOffset,vec2(.45,.893))+.19)-.19,0.)));
    contact *= mix(.45,1.,smoothstep(0.,.58,entryEdge));
    light *= contact * mix(.66,1.,smoothstep(0.,1.,5.95-abs(p.x)));
    vec2 ruv = reflectionUv.xy / reflectionUv.w;
    vec2 ripple = (vec2(detail,grain)-.45)*vec2(.006,.011);
    vec2 blur = vec2(.007,.014) * (.45 + .8 * grain);
    vec3 refl = texture2D(tDiffuse, ruv + ripple).rgb * .28;
    refl += texture2D(tDiffuse, ruv + ripple + blur).rgb * .18;
    refl += texture2D(tDiffuse, ruv + ripple - blur).rgb * .18;
    refl += texture2D(tDiffuse, ruv + ripple + vec2(blur.x,-blur.y)).rgb * .18;
    refl += texture2D(tDiffuse, ruv + ripple + vec2(-blur.x,blur.y)).rgb * .18;
    float fresnel = pow(1.-abs(normalize(cameraPosition-p).y),2.);
    vec3 result = base * light * shade + refl * (.045 + .18*fresnel) * (1.-.53*grout) * contact;
  #else
    vec3 result = base * light * shade;
  #endif
  float haze = 1. - exp(-.009 * max(0.,length(cameraPosition - p) - 9.));
  gl_FragColor = vec4(mix(result,vec3(.039,.040,.040),haze*.72),1.);
  #include <colorspace_fragment>
}
`;

function ink(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { context, map };
}

export function mountTourSpace(
  host: HTMLDivElement,
  works: Work[],
  options: TourOptions,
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
  scene.background = new T.Color("#252522");
  const camera = new T.PerspectiveCamera(55, 1, 0.055, 115);
  camera.rotation.order = "YXZ";
  const loader = new T.TextureLoader();
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const maps = new Set<T.Texture>();
  const staticParts: T.Mesh[] = [];
  const occluders: T.Mesh[] = [];
  const frames: {
    anchor: T.Group;
    mount: T.Group;
    photo: T.Mesh;
    pin: T.Vector3;
    width: number;
    height: number;
  }[] = [];
  const boxGeometry = new T.BoxGeometry();
  const planeGeometry = new T.PlaneGeometry();
  const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
  [boxGeometry, planeGeometry, cylinder].forEach((g) => geometries.add(g));
  let disposed = false;
  let animation = 0;
  let progress = T.MathUtils.clamp(options.initial, 0, works.length);
  let yaw = 0;
  let pitch = 0;
  let strafe = 0;
  let ready = false;
  const readyPromises: Promise<unknown>[] = [];
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  function loadImage(
    url: string,
    complete: (map: T.Texture) => void,
    essential = false,
  ) {
    let settle: (() => void) | undefined;
    if (essential)
      readyPromises.push(
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
      );
    const map = loader.load(
      url,
      (tex) => {
        if (!disposed) {
          complete(tex);
          redraw();
        }
        settle?.();
      },
      undefined,
      () => {
        settle?.();
      },
    );
    maps.add(map);
    return map;
  }
  const aggregate = loadImage("/museum/concrete.webp", () => {}, true);
  aggregate.wrapS = aggregate.wrapT = T.RepeatWrapping;
  aggregate.anisotropy = anisotropy;
  const uniforms = (pigment: string, finish: number) => ({
    pigment: { value: new T.Color(pigment) },
    finish: { value: finish },
    concrete: { value: aggregate },
    exhibitCount: { value: works.length },
    bay: { value: BAY },
    startZ: { value: FIRST_Z },
  });
  function surface(color: string, finish = 0) {
    const mat = new T.ShaderMaterial({
      uniforms: uniforms(color, finish),
      vertexShader: vertex,
      fragmentShader: fragment,
    });
    materials.add(mat);
    return mat;
  }
  function basic(color: string, map?: T.Texture, transparent = false) {
    const mat = new T.MeshBasicMaterial({
      color,
      map: map || null,
      transparent,
      depthWrite: !transparent,
    });
    materials.add(mat);
    if (map) maps.add(map);
    return mat;
  }
  const charcoal = surface("#464741");
  const cement = surface("#79796f");
  const plaster = surface("#737269", 1);
  const oxide = surface("#752a32", 1);
  const pale = surface("#959084", 1);
  const steel = surface("#292b29", 5);
  const pewter = surface("#656660", 5);
  const oak = surface("#6f5038", 4);
  const black = surface("#20211f", 5);
  const frameLip = surface("#5c5951", 5);
  const matBoard = basic("#d9d6cb");
  const glow = basic("#ffe8bc");
  const ceilingPane = basic("#e3d3b2");
  const endZ = FIRST_Z - Math.max(2, works.length) * BAY - 3.8;
  const frontZ = 28;
  const hallLength = frontZ - endZ;
  const midZ = (frontZ + endZ) / 2;

  function shape(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    batch = true,
  ) {
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    parent.add(obj);
    if (batch) staticParts.push(obj);
    return obj;
  }
  function box(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    return shape(parent, boxGeometry, mat, x, y, z, w, h, d);
  }
  function line(
    parent: T.Object3D,
    mat: T.Material,
    a: T.Vector3,
    b: T.Vector3,
    width: number,
    depth: number,
    geo: T.BufferGeometry = boxGeometry,
  ) {
    const direction = b.clone().sub(a);
    const c = a.clone().add(b).multiplyScalar(0.5);
    const obj = shape(
      parent,
      geo,
      mat,
      c.x,
      c.y,
      c.z,
      width,
      direction.length(),
      depth,
    );
    obj.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      direction.normalize(),
    );
    return obj;
  }
  function group(x: number, y: number, z: number, angle = 0) {
    const root = new T.Group();
    root.position.set(x, y, z);
    root.rotation.y = angle;
    scene.add(root);
    return root;
  }
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function decal(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
  ) {
    return shape(parent, planeGeometry, mat, x, y, z, width, height, 1, false);
  }

  const floor = new Reflector(
    new T.PlaneGeometry(HALF_WIDTH * 2 + 0.55, hallLength),
    {
      textureWidth: 384,
      textureHeight: 228,
      multisample: 0,
      clipBias: 0.002,
      shader: {
        uniforms: {
          ...uniforms("#585a54", 2),
          tDiffuse: { value: null },
          color: { value: new T.Color() },
          textureMatrix: { value: new T.Matrix4() },
        },
        vertexShader: "#define POLISHED_FLOOR\n" + vertex,
        fragmentShader: "#define POLISHED_FLOOR\n" + fragment,
      },
    },
  );
  // Reflector clones sampler uniforms along with scalar uniforms.
  const floorMaterial = floor.material as T.ShaderMaterial;
  (floorMaterial.uniforms.concrete.value as T.Texture).dispose();
  floorMaterial.uniforms.concrete.value = aggregate;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, midZ);
  scene.add(floor);
  geometries.add(floor.geometry);

  box(scene, charcoal, 0, 2.99, endZ, HALF_WIDTH * 2, 6.1, 0.45);
  box(scene, charcoal, 0, 2.99, frontZ, HALF_WIDTH * 2, 6.1, 0.45);
  for (const side of [-1, 1]) {
    box(
      scene,
      cement,
      side * (HALF_WIDTH + 0.16),
      2.13,
      midZ,
      0.36,
      4.26,
      hallLength,
    );
    box(
      scene,
      charcoal,
      side * (HALF_WIDTH + 0.19),
      5.04,
      midZ,
      0.38,
      1.65,
      hallLength,
    );
    box(
      scene,
      steel,
      side * (HALF_WIDTH - 0.015),
      0.062,
      midZ,
      0.04,
      0.12,
      hallLength,
    );
    const shoulder = box(
      scene,
      charcoal,
      side * 5.39,
      5.45,
      midZ,
      1.75,
      0.4,
      hallLength,
    );
    shoulder.rotation.z = -side * 0.7;
  }
  box(scene, charcoal, 1.32, 6.08, midZ, 6.9, 0.43, hallLength);
  box(scene, charcoal, -4.27, 6.08, midZ, 1.55, 0.43, hallLength);
  for (const x of [-3.48, -2.12])
    box(scene, cement, x, 6.31, midZ, 0.14, 0.88, hallLength);
  box(scene, ceilingPane, -2.8, 6.73, midZ, 1.45, 0.05, hallLength);
  for (let z = endZ + 0.45; z < frontZ; z += 1.85)
    box(scene, steel, -2.8, 6.58, z, 1.48, 0.13, 0.075);

  const portalShape = new T.Shape();
  const outline = [
    [-6.07, -0.04],
    [-6.07, 4.62],
    [-4.3, 6.34],
    [4.3, 6.34],
    [6.07, 4.62],
    [6.07, -0.04],
    [5.38, -0.04],
    [5.38, 4.33],
    [4.04, 5.6],
    [-4.04, 5.6],
    [-5.38, 4.33],
    [-5.38, -0.04],
  ];
  outline.forEach(([x, y], i) =>
    i === 0 ? portalShape.moveTo(x, y) : portalShape.lineTo(x, y),
  );
  portalShape.closePath();
  const rib = new T.ExtrudeGeometry(portalShape, {
    depth: 0.65,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.016,
    bevelThickness: 0.016,
  });
  geometries.add(rib);
  for (let z = FIRST_Z + 3.8 + 2 * BAY; z > endZ + 0.5; z -= BAY) {
    shape(scene, rib, cement, 0, 0, z, 1, 1, 1);
    for (const side of [-1, 1]) {
      box(scene, steel, side * 4.36, 5.33, z - 3.55, 0.068, 0.065, 6.94);
      box(scene, steel, side * 4.36, 5.58, z - 2.1, 0.017, 0.49, 0.017);
      box(scene, steel, side * 4.36, 5.58, z - 5.24, 0.017, 0.49, 0.017);
    }
  }

  // A pair of dark fire doors closes the perspective through the successive portals.
  const endDoor = group(0.05, 0, endZ + 0.31);
  box(endDoor, steel, 0, 1.57, 0, 2.35, 3.14, 0.085);
  for (const side of [-1, 1]) {
    box(endDoor, charcoal, side * 0.565, 1.51, 0.047, 1.1, 3, 0.035);
    box(endDoor, pewter, side * 0.125, 1.3, 0.09, 0.025, 0.44, 0.05);
  }
  const washShadow = ink(384, 320);
  washShadow.context.shadowColor = "rgba(0,0,0,.62)";
  washShadow.context.shadowBlur = 12;
  washShadow.context.fillStyle = "rgba(0,0,0,.52)";
  washShadow.context.fillRect(22, 22, 340, 276);
  const shadowMat = basic("#ffffff", washShadow.map, true);

  const contact = ink(512, 196);
  contact.context.filter = "blur(15px)";
  contact.context.fillStyle = "rgba(0,0,0,.42)";
  contact.context.fillRect(66, 63, 384, 64);
  const benchShadow = basic("#ffffff", contact.map, true);
  function bench(x: number, z: number, angle: number) {
    const base = group(x, 0, z, angle);
    const shadow = decal(base, benchShadow, 0.06, 0.009, -0.025, 3.78, 1.36);
    shadow.rotation.x = -Math.PI / 2;
    for (const shift of [-0.16, 0, 0.16])
      box(base, oak, 0, 0.5, shift, 2.65, 0.105, 0.15);
    box(base, steel, 0, 0.395, 0, 2.4, 0.1, 0.25);
    for (const foot of [-0.91, 0.91]) {
      box(base, black, foot, 0.21, 0, 0.115, 0.4, 0.32);
      box(base, black, foot, 0.034, 0, 0.3, 0.06, 0.43);
    }
  }
  bench(-3.17, 5.1, 0.32);

  function lamp(anchor: T.Group) {
    const swivel = v(0.04, 4.44, 1.68);
    const end = v(0.04, 4.16, 1.48);
    const top = v(0.04, 5.32, 1.68);
    line(anchor, steel, swivel, top, 0.035, 0.035);
    const trackStart = anchor.localToWorld(top.clone());
    const trackEnd = trackStart.clone();
    trackEnd.x = Math.sign(anchor.position.x) * 4.36;
    line(scene, steel, trackStart, trackEnd, 0.055, 0.061);
    box(anchor, black, 0.04, 5.32, 1.68, 0.34, 0.065, 0.085);
    line(anchor, steel, swivel, end, 0.102, 0.102, cylinder);
    const rim = end.clone().add(v(0, -0.018, -0.013));
    line(anchor, glow, end, rim, 0.08, 0.08, cylinder);
  }

  const entry = group(-3.32, 0, 2.86, 0.466);
  box(entry, oxide, 0, 2.2, -0.19, 5.17, 4.4, 0.38);
  box(entry, black, 0, 0.027, -0.2, 5.12, 0.053, 0.33);
  lamp(entry);
  const title = ink(1536, 920);
  const titleMat = basic("#ffffff", title.map, true);
  const titleDecal = decal(entry, titleMat, 0.2, 2.28, 0.006, 4.18, 2.5);
  titleDecal.renderOrder = 1;
  function drawTitle() {
    if (disposed) return;
    const c = title.context;
    c.clearRect(0, 0, 1536, 920);
    c.fillStyle = "#e6d6c1";
    c.font = '500 37px "IBM Plex Mono", monospace';
    c.fillText("SOUTH AFRICA  /  AFTER 1994", 10, 102);
    c.fillRect(12, 152, 108, 4);
    c.font = '400 319px "Tour Monument", Impact, sans-serif';
    c.fillText("BLOOD &", 0, 513, 1508);
    c.fillText("BETRAYAL", 0, 851, 1508);
    title.map.needsUpdate = true;
    redraw();
  }
  const type = new FontFace(
    "Tour Monument",
    'url("/fonts/1Ptgg87LROyAm0K0.ttf")',
  );
  drawTitle();
  readyPromises.push(
    type
      .load()
      .then((face) => {
        if (!disposed) {
          document.fonts.add(face);
          drawTitle();
        }
      })
      .catch(() => {}),
  );

  function label(anchor: T.Group, work: Work) {
    const ticket = ink(640, 288);
    const c = ticket.context;
    c.fillStyle = "#d4cebc";
    c.fillRect(0, 0, 640, 288);
    c.fillStyle = "#38382f";
    c.font = "20px monospace";
    c.fillText(work.date.toUpperCase(), 34, 51, 566);
    c.font = "bold 38px Arial, sans-serif";
    const lines: string[] = [];
    let lineText = "";
    for (const word of work.title.split(/\s+/)) {
      if (lineText && c.measureText(lineText + " " + word).width > 564) {
        lines.push(lineText);
        lineText = "";
      }
      lineText += (lineText ? " " : "") + word;
    }
    lines.push(lineText);
    lines.slice(0, 3).forEach((t, i) => c.fillText(t, 33, 110 + i * 43, 572));
    c.fillRect(34, 247, 45, 3);
    return decal(
      anchor,
      basic("#e4dfcf", ticket.map),
      0,
      1.42,
      0.012,
      0.36,
      0.162,
    );
  }

  const loaders: (() => void)[] = [];
  works.forEach((work, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    const anchor = group(side * 3.52, 0, FIRST_Z - index * BAY, -side * 0.71);
    const wall = index === 0 ? plaster : index % 4 === 2 ? pale : cement;
    box(anchor, wall, 0, 2.07, -0.22, 4.53, 4.14, 0.44);
    box(anchor, steel, 0, 0.031, -0.225, 4.49, 0.062, 0.42);
    lamp(anchor);
    const ticket = label(anchor, work);
    if (index % 3 === 2)
      bench(-side * 3.55, FIRST_Z - index * BAY + 1.0, Math.PI * 0.5);
    if (index % 3 === 1 && index < works.length - 1) {
      const passageZ = anchor.position.z - 3.55;
      for (const s of [-1, 1]) {
        box(scene, charcoal, s * 4.05, 2.42, passageZ, 3.78, 4.84, 0.63);
        box(scene, steel, s * 2.17, 1.72, passageZ + 0.01, 0.07, 3.44, 0.67);
      }
      box(scene, cement, 0, 4.16, passageZ, 4.34, 1.36, 0.63);
    }
    const mount = new T.Group();
    mount.position.set(0, 2.09, 0.015);
    anchor.add(mount);
    const shadow = decal(mount, shadowMat, 0.026, -0.025, 0.002, 1, 1);
    const back = shape(
      mount,
      boxGeometry,
      black,
      0,
      0,
      0.051,
      1,
      1,
      0.1,
      false,
    );
    const bevel = shape(
      mount,
      boxGeometry,
      frameLip,
      0,
      0,
      0.105,
      1,
      1,
      0.014,
      false,
    );
    const board = decal(mount, matBoard, 0, 0, 0.115, 1, 1);
    const photoMat = basic("#ffffff");
    const photo = decal(mount, photoMat, 0, 0, 0.117, 1, 1);
    photo.visible = false;
    photo.userData.work = index;
    const frame = {
      anchor,
      mount,
      photo,
      pin: v(0, 0, 0),
      width: 0,
      height: 0,
    };
    frames.push(frame);
    function sizeFrame(aspect: number) {
      const maxHeight = index === 0 ? 2.67 : 2.51;
      const maxWidth = 3.2;
      const height = Math.min(maxWidth / aspect, maxHeight);
      const width = height * aspect;
      const border = aspect < 0.65 ? 0.115 : 0.095;
      frame.width = width + border * 2 + 0.11;
      frame.height = height + border * 2 + 0.11;
      ticket.position.x = side * (frame.width / 2 + 0.28);
      photo.scale.set(width, height, 1);
      board.scale.set(width + border * 2, height + border * 2, 1);
      bevel.scale.set(frame.width - 0.043, frame.height - 0.043, 0.014);
      back.scale.set(frame.width, frame.height, 0.1);
      shadow.scale.set(
        (frame.width + 0.11) * 1.13,
        (frame.height + 0.12) * 1.15,
        1,
      );
      frame.pin.set(width * 0.38, -height * 0.34, 0.15);
    }
    sizeFrame(1.3);
    let requested = false;
    loaders.push(() => {
      if (requested || !work.image) return;
      requested = true;
      loadImage(
        work.image,
        (tex) => {
          const image = tex.image as HTMLImageElement;
          if (!image.naturalWidth || !image.naturalHeight) return;
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = anisotropy;
          photoMat.map = tex;
          photoMat.needsUpdate = true;
          sizeFrame(image.naturalWidth / image.naturalHeight);
          photo.visible = true;
        },
        Math.abs(index - Math.max(0, Math.round(options.initial) - 1)) <= 1,
      );
    });
  });
  // Batch stationary architecture by finish and longitudinal slice. A long gallery
  // consequently has a bounded number of visible draw calls on mobile GPUs.
  scene.updateMatrixWorld(true);
  const batches = new Map<
    string,
    { material: T.Material; pieces: T.BufferGeometry[] }
  >();
  for (const mesh of staticParts) {
    const material = mesh.material as T.Material;
    const slice = Math.floor(mesh.matrixWorld.elements[14] / (BAY * 3));
    const key = material.uuid + ":" + slice;
    const batch = batches.get(key) ?? { material, pieces: [] };
    const geometry = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    batch.pieces.push(geometry);
    batches.set(key, batch);
    mesh.removeFromParent();
  }
  for (const { material, pieces } of batches.values()) {
    const geometry = mergeGeometries(pieces)!;
    geometry.computeBoundingSphere();
    const obj = new T.Mesh(geometry, material);
    scene.add(obj);
    occluders.push(obj);
    geometries.add(geometry);
    pieces.forEach((piece) => piece.dispose());
  }

  const pointer = new T.Vector2();
  const ray = new T.Raycaster();
  const items = frames.map((f) => f.photo);
  const projected = v(0, 0, 0);
  const look = v(0, 0, 0);
  const posA = v(0, 0, 0),
    posB = v(0, 0, 0),
    aimA = v(0, 0, 0),
    aimB = v(0, 0, 0);
  const up = v(0, 1, 0);
  function cameraStop(index: number, eye: T.Vector3, aim: T.Vector3) {
    const halfTan = Math.tan(T.MathUtils.degToRad(camera.fov) * 0.5);
    if (index === 0) {
      const setback = Math.max(
        8.45,
        5.75 / (Math.min(camera.aspect, 2.4) * halfTan),
      );
      eye.set(0.04, 1.78, FIRST_Z + setback);
      aim.set(0, 2.14, FIRST_Z - 2.0);
      return;
    }
    const f = frames[index - 1];
    const distance = Math.max(
      3.88,
      (f.width * 0.53 + 0.31) / (camera.aspect * halfTan),
    );
    eye.set(-0.2, 1.67, distance);
    aim.set(0.02, 1.95, 0);
    f.anchor.localToWorld(eye);
    f.anchor.localToWorld(aim);
  }
  const requestNearby = () => {
    const current = Math.max(0, Math.round(progress) - 1);
    for (
      let i = Math.max(0, current - 2);
      i <= Math.min(works.length - 1, current + 4);
      i++
    )
      loaders[i]();
  };
  function render() {
    animation = 0;
    if (disposed || !host.clientWidth || !host.clientHeight) return;
    const left = Math.floor(progress);
    const right = Math.min(works.length, left + 1);
    const t = progress - left;
    const eased = t * t * (3 - 2 * t);
    cameraStop(left, posA, aimA);
    cameraStop(right, posB, aimB);
    camera.position.lerpVectors(posA, posB, t);
    look.lerpVectors(aimA, aimB, eased);
    // During a crossing the visitor looks briefly down the gallery aisle.
    if (left > 0) look.z -= Math.sin(t * Math.PI) * 3.7;
    camera.lookAt(look);
    camera.rotateOnWorldAxis(up, yaw);
    camera.rotateX(pitch);
    camera.translateX(strafe);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    if (options.onPin) {
      const current = frames[Math.max(0, Math.round(progress) - 1)];
      if (current) {
        projected.copy(current.pin);
        current.mount.localToWorld(projected);
        projected.project(camera);
        options.onPin(
          (projected.x + 1) * 0.5,
          (1 - projected.y) * 0.5,
          current.photo.visible &&
            Math.abs(projected.x) < 0.99 &&
            Math.abs(projected.y) < 0.99 &&
            projected.z > -1 &&
            projected.z < 1,
        );
      } else options.onPin(0, 0, false);
    }
  }
  function redraw() {
    if (!disposed && !animation) animation = requestAnimationFrame(render);
  }
  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.fov = T.MathUtils.lerp(
      66,
      54,
      T.MathUtils.smoothstep(camera.aspect, 0.48, 1.5),
    );
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    redraw();
  }

  let down: { id: number; x: number; y: number; dragged: boolean } | undefined;
  function tapStart(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false };
  }
  function tapMove(e: PointerEvent) {
    if (
      down &&
      down.id === e.pointerId &&
      Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7
    )
      down.dragged = true;
  }
  function tapEnd(e: PointerEvent) {
    if (!down || down.id !== e.pointerId) return;
    tapMove(e);
    const tap = !down.dragged;
    down = undefined;
    if (!tap) return;
    const r = host.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray
      .intersectObjects(items, false)
      .find((h) => h.object.visible);
    if (!hit) return;
    ray.far = Math.max(0, hit.distance - 0.012);
    const blocked = ray.intersectObjects(occluders, false).length > 0;
    ray.far = Infinity;
    if (!blocked) options.onInspect(hit.object.userData.work as number);
  }
  const cancelTap = () => {
    down = undefined;
  };
  host.addEventListener("pointerdown", tapStart);
  host.addEventListener("pointermove", tapMove);
  host.addEventListener("pointerup", tapEnd);
  host.addEventListener("pointercancel", cancelTap);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  requestNearby();
  Promise.all(readyPromises).then(() => {
    if (disposed || ready) return;
    if (animation) cancelAnimationFrame(animation);
    render();
    ready = true;
    host.dataset.ready = "true";
    renderer.domElement.dataset.ready = "true";
    options.onReady();
  });
  function getHotspots(): { index: number; polygon: [number, number][] }[] {
    if (disposed) return [];
    if (animation) {
      cancelAnimationFrame(animation);
      render();
    }
    const hotspots: {
      index: number;
      polygon: [number, number][];
      distance: number;
    }[] = [];
    const cast = new T.Raycaster();
    frames.forEach(({ photo, mount }, index) => {
      if (!photo.visible) return;
      const center = photo.getWorldPosition(new T.Vector3());
      const toEye = camera.position.clone().sub(center);
      const normal = new T.Vector3(0, 0, 1).transformDirection(
        mount.matrixWorld,
      );
      if (
        normal.dot(toEye) <= 0 ||
        center.clone().applyMatrix4(camera.matrixWorldInverse).z >= -0.05
      )
        return;
      const corners = [
        [-0.5, 0.5],
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, -0.5],
      ].map(([x, y]) => photo.localToWorld(v(x, y, 0)));
      const projectedCorners = corners.map((c) => c.clone().project(camera));
      if (
        projectedCorners.every((c) => c.x < -1) ||
        projectedCorners.every((c) => c.x > 1) ||
        projectedCorners.every((c) => c.y < -1) ||
        projectedCorners.every((c) => c.y > 1) ||
        projectedCorners.every((c) => c.z > 1)
      )
        return;
      const unobstructed = [center, ...corners].some((point) => {
        const direction = point.clone().sub(camera.position);
        cast.far = direction.length() - 0.012;
        cast.set(camera.position, direction.normalize());
        return !cast.intersectObjects(occluders, false).length;
      });
      if (!unobstructed) return;
      hotspots.push({
        index,
        polygon: projectedCorners.map((c) => [
          (c.x + 1) * 0.5,
          (1 - c.y) * 0.5,
        ]),
        distance: toEye.lengthSq(),
      });
    });
    return hotspots
      .sort((a, b) => a.distance - b.distance)
      .map(({ index, polygon }) => ({ index, polygon }));
  }
  return {
    getHotspots,
    move(next: number, lookYaw: number, lookPitch: number, lateral = 0) {
      next = T.MathUtils.clamp(next, 0, works.length);
      lookPitch = T.MathUtils.clamp(lookPitch, -1.27, 1.27);
      if (
        progress === next &&
        yaw === lookYaw &&
        pitch === lookPitch &&
        strafe === lateral
      )
        return;
      progress = next;
      yaw = lookYaw;
      pitch = lookPitch;
      strafe = lateral;
      requestNearby();
      redraw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(animation);
      observer.disconnect();
      host.removeEventListener("pointerdown", tapStart);
      host.removeEventListener("pointermove", tapMove);
      host.removeEventListener("pointerup", tapEnd);
      host.removeEventListener("pointercancel", cancelTap);
      delete host.dataset.ready;
      if (type.status === "loaded") document.fonts.delete(type);
      floor.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      maps.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
