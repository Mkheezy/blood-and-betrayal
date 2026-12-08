// Capture each room's entrance and exit cameras for visitors using still viewpoints.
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
  .museum-sound-controls { visibility: hidden !important; }
  .topic-room-stage > :not(.topic-room-world) { visibility: hidden !important; }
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
  const ids = [];
  for (const level of [1, 2, 3]) {
    const entrance = level === 1 ? "entrance" : "floor-" + level;
    const hash = level === 1 ? "entrance" : "floor/" + level;
    await page.goto(new URL("/#" + hash, origin).href, {
      waitUntil: "domcontentloaded",
    });
    await page
      .locator(`.main-hall .tour-stage[data-stop="${entrance}"]`)
      .waitFor();
    const stops = await page
      .locator(".main-hall .tour-track button[data-stop]")
      .evaluateAll((buttons) =>
        buttons.slice(1).map((button) => button.dataset.stop),
      );
    if (!stops.length) throw new Error("No rooms found on floor " + level);
    ids.push(...stops);
  }
  for (const { width, height, suffix } of viewports) {
    await page.setViewportSize({ width, height });
    for (const id of ids) {
      await page.goto(new URL("/#room/" + id, origin).href, {
        waitUntil: "domcontentloaded",
      });
      const room = page.locator(`.topic-room[data-room="${id}"]`);
      for (const station of ["overview", "exit"]) {
        if (station === "exit") {
          await room
            .getByRole("button", { name: "Room contents", exact: true })
            .click();
          await page.locator("dialog[open] [data-room-doorway]").click();
        }
        const stage = room.locator(
          `.topic-room-stage[data-station="${station}"]`,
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
        const name = id + (station === "exit" ? "-exit" : "") + suffix;
        const view = await world.evaluate((host) => {
          host.dispatchEvent(new Event("tour-snapshot"));
          return {
            size: [host.clientWidth, host.clientHeight],
            hotspots: JSON.parse(host.dataset.hotspots),
            door: JSON.parse(host.dataset.door),
            plaques: JSON.parse(host.dataset.plaques),
          };
        });
        for (const key of ["hotspots", "plaques"]) {
          view[key] = view[key]
            .map(({ index, polygon }) => ({
              index,
              polygon: clipToScreen(polygon),
            }))
            .filter(({ polygon }) => polygon.length >= 3);
        }
        if (!view.plaques.length) delete view.plaques;
        if (view.door) {
          const polygon = clipToScreen(view.door.polygon);
          view.door = polygon.length >= 3 ? { polygon } : null;
        }
        if (station === "overview" && !view.hotspots.length)
          throw new Error("No selectable works visible in " + name);
        if (station === "exit" && !view.door)
          throw new Error("No doorway visible in " + name);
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
          view.door ? "and doorway" : "",
        );
      }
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
