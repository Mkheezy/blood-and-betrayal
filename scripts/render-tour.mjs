// Capture each hall, its framed photographs and the lift from the live museum camera.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const origin = process.env.MUSEUM_ORIGIN || "http://localhost:3000";
const out = path.resolve("public/tour/views");
const dir = await mkdtemp(path.join(tmpdir(), "museum-camera-"));
const pins = {};
let browser;
try {
  await mkdir(out, { recursive: true });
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
  const hall = page.locator(".main-hall");
  for (const [width, height, suffix] of [
    [1440, 900, ""],
    [450, 820, "-small"],
  ]) {
    await page.setViewportSize({ width, height });
    for (const level of [1, 2, 3]) {
      const entrance = level === 1 ? "entrance" : "floor-" + level;
      const route = level === 1 ? "entrance" : "floor/" + level;
      await page.goto(new URL("/#" + route, origin).href, {
        waitUntil: "domcontentloaded",
      });
      await hall.locator(`.tour-stage[data-stop="${entrance}"]`).waitFor();
      const ids = await hall
        .locator(".tour-track button[data-stop]")
        .evaluateAll((buttons) =>
          buttons.slice(1).map((button) => button.dataset.stop),
        );
      if (!ids.length) throw new Error("No exhibits found on floor " + level);
      for (const id of [entrance, ...ids, "lift-" + level]) {
        if (id !== entrance) {
          await page.evaluate(
            (id) => {
              location.hash = id;
            },
            id === "lift-" + level ? "floor/" + level + "/lift" : id,
          );
        }
        const world = hall.locator(
          `.tour-stage[data-stop="${id}"] .tour-world[data-ready="true"]`,
        );
        const canvas = world.locator("canvas");
        await canvas.waitFor({ timeout: 90000 });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
        });
        const frame = await world.evaluate((host) => {
          host.dispatchEvent(new Event("tour-snapshot"));
          const marker = host.parentElement.querySelector(".live-pin");
          return {
            size: [host.clientWidth, host.clientHeight],
            pin: ["--pin-x", "--pin-y"].map((k) =>
              Number(parseFloat(marker.style.getPropertyValue(k)).toFixed(2)),
            ),
            hotspots: JSON.parse(host.dataset.hotspots),
            lift: JSON.parse(host.dataset.lift),
            plaques: JSON.parse(host.dataset.plaques),
          };
        });
        if (!frame.plaques.length) delete frame.plaques;
        const name = id + suffix;
        const source = path.join(dir, name + ".png");
        await canvas.screenshot({
          path: source,
          style:
            ".museum-sound-controls,.tour-stage > :not(.tour-world) {visibility:hidden!important} .tour-world{z-index:100!important}",
        });
        execFileSync("convert", [
          source,
          "-quality",
          "86",
          path.join(out, name + ".webp"),
        ]);
        pins[name] = frame;
        console.log(
          "Captured",
          name,
          frame.size,
          "with",
          frame.hotspots.length,
          "works and",
          frame.lift.length,
          "lift panels",
        );
      }
    }
  }
  await writeFile(
    path.resolve("lib/tour-viewpoints.json"),
    JSON.stringify(pins, null, 2) + "\n",
  );
} finally {
  await browser?.close();
  await rm(dir, { recursive: true, force: true });
}
