// Capture the real gallery camera and its photo positions for browsers without WebGL.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
const origin = process.env.MUSEUM_ORIGIN || "http://localhost:3000",
  out = path.resolve("public/tour/views");
const dir = await mkdtemp(path.join(tmpdir(), "museum-camera-"));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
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
const pins = {};
try {
  const page = await browser.newPage({
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  page.on("pageerror", (err) => console.error(err.message));
  for (const [width, height, suffix] of [
    [1440, 900, ""],
    [450, 820, "-small"],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    const world = page.locator(".tour-world[data-ready=true]");
    await world.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({
      content:
        ".floor-label,.photo-pin,.initial-orientation{visibility:hidden!important}",
    });
    const ids = await page
      .locator(".tour-track button")
      .evaluateAll((btns) => btns.map((b) => b.dataset.stop));
    for (const id of ids) {
      await page.evaluate((id) => {
        location.hash = id;
      }, id);
      await page.locator('.tour-stage[data-stop="' + id + '"]').waitFor();
      await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            ),
          ),
      );
      const source = path.join(dir, id + suffix + ".png");
      // The canvas has loaded archival textures before the renderer signals readiness.
      await world.screenshot({ path: source });
      execFileSync("convert", [
        source,
        "-quality",
        "86",
        path.join(out, id + suffix + ".webp"),
      ]);
      pins[id + suffix] = await page.evaluate(() => {
        const host = document.querySelector(".tour-world");
        host.dispatchEvent(new Event("tour-snapshot"));
        const pin = document.querySelector(".live-pin");
        const point = ["--pin-x", "--pin-y"].map((k) =>
          Number(parseFloat(pin.style.getPropertyValue(k)).toFixed(2)),
        );
        const hotspots = JSON.parse(host.dataset.hotspots);
        return {
          size: [host.clientWidth, host.clientHeight],
          pin: point,
          hotspots,
        };
      });
      console.log(
        id + suffix,
        pins[id + suffix].pin,
        pins[id + suffix].hotspots.length,
      );
    }
  }
  await writeFile(
    path.resolve("lib/tour-viewpoints.json"),
    JSON.stringify(pins, null, 2) + "\n",
  );
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}
