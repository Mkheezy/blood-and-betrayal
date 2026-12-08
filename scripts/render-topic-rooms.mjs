// Capture each room's entrance camera for visitors using still viewpoints.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const origin = process.env.MUSEUM_ORIGIN || "http://localhost:3000";
const destination = path.resolve("public/rooms/views");
const viewports = [
  { width: 1440, height: 900, suffix: "" },
  { width: 450, height: 820, suffix: "-small" },
];
const screenshotStyle = `
  .room-hud, .room-pin, .room-instruction { visibility: hidden !important; }
  .topic-room-stage { z-index: 9999 !important; }
  .topic-room-world { z-index: 9999 !important; }
`;
// A frame partly outside the viewport still has a selectable visible polygon.
function clipToScreen(polygon) {
  for (const [axis, edge, direction] of [
    [0, 0, 1],
    [0, 1, -1],
    [1, 0, 1],
    [1, 1, -1],
  ]) {
    const clipped = [];
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i],
        q = polygon[(i + 1) % polygon.length];
      const pIn = (p[axis] - edge) * direction >= 0;
      const qIn = (q[axis] - edge) * direction >= 0;
      if (pIn) clipped.push(p);
      if (pIn !== qIn) {
        const t = (edge - p[axis]) / (q[axis] - p[axis]);
        const crossing = [...p];
        crossing[axis] = edge;
        crossing[1 - axis] += t * (q[1 - axis] - p[1 - axis]);
        clipped.push(crossing);
      }
    }
    polygon = clipped;
  }
  return polygon.map((point) => point.map((n) => Number(n.toFixed(6))));
}

const viewpoints = {};
const scratch = await mkdtemp(path.join(tmpdir(), "topic-room-cameras-"));
let browser;
try {
  await mkdir(destination, { recursive: true });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--no-sandbox",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "--disable-dev-shm-usage",
    ],
  });
  const page = await browser.newPage({
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  const stops = page.locator(
    '.tour-track button[data-stop]:not([data-stop="entrance"])',
  );
  await stops.first().waitFor({ state: "attached" });
  const ids = await stops.evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute("data-stop")),
  );
  for (const { width, height, suffix } of viewports) {
    await page.setViewportSize({ width, height });
    for (const id of ids) {
      await page.goto(new URL("/#room/" + id, origin).href, {
        waitUntil: "domcontentloaded",
      });
      const stage = page.locator(
        `.topic-room[data-room="${id}"] .topic-room-stage[data-station="overview"]`,
      );
      const world = stage.locator('.topic-room-world[data-ready="true"]');
      const canvas = world.locator("canvas");
      await canvas.waitFor({ timeout: 90000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      });
      const name = id + suffix;
      const view = await world.evaluate((host) => {
        host.dispatchEvent(new Event("tour-snapshot"));
        return {
          size: [host.clientWidth, host.clientHeight],
          hotspots: JSON.parse(host.dataset.hotspots),
        };
      });
      view.hotspots = view.hotspots
        .map(({ index, polygon }) => ({
          index,
          polygon: clipToScreen(polygon),
        }))
        .filter(({ polygon }) => polygon.length >= 3);
      if (!view.hotspots.length)
        throw new Error("No selectable works visible in " + name);
      viewpoints[name] = view;
      const png = path.join(scratch, name + ".png");
      await canvas.screenshot({ path: png, style: screenshotStyle });
      execFileSync("convert", [
        png,
        "-quality",
        "86",
        path.join(destination, name + ".webp"),
      ]);
      console.log(
        "Captured",
        name,
        view.size,
        "with",
        view.hotspots.length,
        "visible works",
      );
    }
  }
  await writeFile(
    path.resolve("lib/room-viewpoints.json"),
    JSON.stringify(viewpoints, null, 2) + "\n",
  );
} finally {
  await browser?.close();
  await rm(scratch, { recursive: true, force: true });
}
