// Regenerate the silent camera path and room stills from the live museum renderer.
import { chromium } from "playwright";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
const origin = process.env.MUSEUM_ORIGIN || "http://localhost:3000";
const output = path.resolve("public/museum");
const temp = await mkdtemp(path.join(tmpdir(), "bb-museum-frames-"));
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
try {
  const page = await browser.newPage({
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  for (const [width, height, suffix] of [
    [1440, 900, ""],
    [480, 870, "-small"],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.locator(".walk-world[data-ready=true]").waitFor();
    await page.addStyleTag({
      content:
        ".entry-tableau,.walk-copy,.walk-scrim,.walk-plate,.walk-top,.walk-poster,nextjs-portal{visibility:hidden!important}",
    });
    const ids = await page
      .locator(".walk-anchor")
      .evaluateAll((anchors) => anchors.map((a) => a.id).filter(Boolean));
    const stage = page.locator(".walk-world");
    const steps = 18;
    for (let f = 0; f <= (ids.length - 1) * steps; f++) {
      await page.evaluate(async (p) => {
        const track = document.querySelector(".walk-track"),
          stage = document.querySelector(".walk-stage");
        const stride =
          (track.offsetHeight - stage.offsetHeight) /
          (document.querySelectorAll(".walk-anchor").length - 1);
        // The sticky stage starts directly below the header.
        window.scrollTo({ top: p * stride, behavior: "instant" });
        await new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
        );
      }, f / steps);
      if (f % steps === 0) {
        await page.locator(".walk-world[data-ready=true]").waitFor();
        await page.waitForTimeout(160);
      }
      const file = path.join(temp, String(f).padStart(4, "0") + ".jpg");
      await stage.screenshot({
        path: file,
        type: "jpeg",
        quality: 92,
        animations: "allow",
      });
      if (f % steps === 0) {
        const id = ids[f / steps];
        execFileSync("convert", [
          file,
          "-strip",
          "-quality",
          suffix ? "78" : "83",
          path.join(output, id + suffix + ".webp"),
        ]);
        console.log("Rendered", id + suffix);
      }
    }
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-framerate",
      "18",
      "-i",
      path.join(temp, "%04d.jpg"),
      "-vf",
      suffix ? "scale=480:-2" : "scale=960:-2",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "24",
      "-g",
      "6",
      "-keyint_min",
      "6",
      "-sc_threshold",
      "0",
      "-preset",
      "medium",
      "-movflags",
      "+faststart",
      "-an",
      path.join(output, "walk" + suffix + ".mp4"),
    ]);
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      path.join(output, "walk" + suffix + ".mp4"),
      "-c:v",
      "libvpx-vp9",
      "-crf",
      "35",
      "-b:v",
      "0",
      "-g",
      "6",
      "-deadline",
      "realtime",
      "-cpu-used",
      "5",
      "-row-mt",
      "1",
      "-pix_fmt",
      "yuv420p",
      "-an",
      path.join(output, "walk" + suffix + ".webm"),
    ]);
  }
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}
