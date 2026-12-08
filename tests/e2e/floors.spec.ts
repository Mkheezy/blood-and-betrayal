import { test, expect } from "@playwright/test";
import marikana from "../../lib/tour-marikana-plate.json" with { type: "json" };

for (const [level, first, firstName, second, secondName] of [
  [2, "biko", "Biko", "mido-macia", "Macia"],
  [3, "sharpeville", "Sharpeville", "mthokozisi-ntumba", "Ntumba"],
] as const) {
  test(
    "the lift and case comparison connect both rooms on floor " + level,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      const hall = page.locator(".main-hall");
      const stage = hall.locator(".tour-stage");
      await hall
        .locator("header")
        .getByRole("button", { name: "Museum lift", exact: true })
        .press("Enter");
      const lift = page.getByRole("dialog");
      await expect(lift).toBeVisible();
      await lift
        .getByRole("button", {
          name: new RegExp("^Floor " + level + "\\b", "i"),
        })
        .press("Enter");
      await expect(page).toHaveURL(new RegExp("/#floor/" + level + "$"));
      await expect(stage).toHaveAttribute("data-stop", "floor-" + level);
      await expect(stage.locator(".tour-view-still img")).toHaveAttribute(
        "src",
        "/tour/views/floor-" + level + ".webp",
      );
      await hall
        .getByRole("button", { name: "Walk forward", exact: true })
        .click();
      await expect(stage).toHaveAttribute("data-stop", first);
      await hall
        .getByRole("button", {
          name: new RegExp("^Enter .*" + firstName + ".* room$", "i"),
        })
        .first()
        .click();
      const room = page.locator(".topic-room");
      await expect(room).toHaveAttribute("data-room", first);
      await room
        .getByRole("button", { name: "Room contents", exact: true })
        .click();
      await page
        .getByRole("button", {
          name: new RegExp("^Visit .*" + secondName + ".* room$", "i"),
        })
        .click();
      await expect(room).toHaveAttribute("data-room", second);
      await expect(page).toHaveURL(new RegExp("/#room/" + second + "$"));
      await room
        .getByRole("button", { name: "Room contents", exact: true })
        .click();
      await page
        .getByRole("button", {
          name: new RegExp("^Visit .*" + firstName + ".* room$", "i"),
        })
        .click();
      await expect(room).toHaveAttribute("data-room", first);
    },
  );
}

test("a keyboard visitor can walk through a room doorway back to the upper hall", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#room/mido-macia");
  const room = page.locator('.topic-room[data-room="mido-macia"]');
  const stage = room.locator(".topic-room-stage");
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .press("Enter");
  const works = page.locator(
    'dialog[open] button[data-station-link]:not([data-station-link="overview"]):not([data-station-link="exit"])',
  );
  const last = await works.last().getAttribute("data-station-link");
  await works.last().press("Enter");
  await expect(stage).toHaveAttribute("data-station", last!);
  await stage.focus();
  await page.keyboard.press("ArrowUp");
  await expect(stage).toHaveAttribute("data-station", "exit");
  const door = stage.locator('img[src="/rooms/views/mido-macia-exit.webp"]');
  await expect(door).toBeVisible();
  await expect
    .poll(() => door.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(100);
  await room
    .getByRole("button", { name: "Walk through the doorway", exact: true })
    .first()
    .press("Enter");
  const hall = page.locator(".main-hall");
  await expect(hall).toBeVisible();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "mido-macia",
  );
  await expect(page).toHaveURL(/\/#mido-macia$/);
  await hall
    .locator("header")
    .getByRole("button", { name: "Museum lift", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Floor 1\b/i })
    .click();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "entrance",
  );
});

test("phone visitors can read the complete hall and room plaques without losing their place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#marikana");
  const hall = page.locator(".main-hall");
  await expect(page.locator(".nearby-plaque")).toHaveCount(0);
  await hall.getByRole("button", { name: "Floor plan", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Read plaque for Marikana", exact: true })
    .click();
  const label = page.locator("dialog[open]");
  await expect(label).toContainText(marikana.caption);
  await expect(label).toContainText("16 August 2012");
  await page.keyboard.press("Escape");
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "marikana",
  );
  await hall
    .getByRole("button", { name: "Enter Marikana room", exact: true })
    .first()
    .click();
  const room = page.locator(".topic-room");
  await room.getByRole("button", { name: "Next work", exact: true }).click();
  await room
    .getByRole("button", {
      name: "Read wall label",
      exact: true,
    })
    .click();
  await expect(label).toContainText(marikana.caption);
  await expect(label).toContainText("Mgcineni Noki");
  expect(await label.evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(room.locator(".topic-room-stage")).toHaveAttribute(
    "data-station",
    "opening-print",
  );
});

test("without WebGL, a visitor can click the lift and room door in the captured views", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type.includes("webgl")
        ? null
        : Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto("/");
  const hall = page.locator(".main-hall");
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-mode",
    "still",
  );
  await hall
    .getByRole("button", { name: "Open the lift controls", exact: true })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Floor 3\b/i })
    .click();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "floor-3",
  );
  await hall.getByRole("button", { name: "Walk forward", exact: true }).click();
  await hall
    .getByRole("button", { name: /^Enter .*Sharpeville.* room$/i })
    .first()
    .click();
  const room = page.locator('.topic-room[data-room="sharpeville"]');
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Walk to the doorway", exact: true })
    .click();
  const exit = room.locator('.topic-room-stage[data-station="exit"]');
  await exit
    .getByRole("button", { name: "Exit through the room door", exact: true })
    .click();
  await expect(hall).toBeVisible();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "sharpeville",
  );
});

test("the plaques in still viewpoints open at their physical location", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#marikana");
  const hall = page.locator(".main-hall");
  const stage = hall.locator(".tour-stage");
  await stage
    .getByRole("button", {
      name: "Enlarge the wall plaque for Marikana",
      exact: true,
    })
    .click();
  const label = page.locator("dialog[open]");
  await expect(label).toContainText(marikana.caption);
  await page.keyboard.press("Escape");
  await hall
    .getByRole("button", { name: "Enter Marikana room", exact: true })
    .first()
    .click();
  const room = page.locator(".topic-room");
  await room
    .getByRole("button", {
      name: "Enlarge the wall plaque for The commission frame",
      exact: true,
    })
    .click();
  await expect(label).toContainText("Mgcineni Noki");
  await page.keyboard.press("Escape");
  await expect(room.locator(".topic-room-stage")).toHaveAttribute(
    "data-station",
    "overview",
  );
});

test("the first-floor case leads through both accounts to the PEBCO Three", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#deokaran");
  const hall = page.locator(".main-hall");
  await hall.getByRole("button", { name: "Compare eras", exact: true }).click();
  const label = page.locator("dialog[open]");
  await expect(
    label.getByText("1985 · National Party · P. W. Botha"),
  ).toBeVisible();
  await expect(label.getByText("2021 · ANC · Ramaphosa")).toBeVisible();
  await expect(label).toContainText("Sipho Hashe");
  await label
    .getByRole("button", { name: "Visit The PEBCO Three room", exact: true })
    .click();
  const room = page.locator(".topic-room");
  await expect(room).toHaveAttribute("data-room", "pebco-three");
  await room.getByRole("button", { name: "Compare eras", exact: true }).click();
  await expect(label).toContainText("Collins Khosa");
  await page.keyboard.press("Escape");
  await room
    .getByRole("button", { name: "Back to main hall", exact: true })
    .click();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "pebco-three",
  );
});

test("the last photograph leads to the actual lift landing and another floor", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#usindiso");
  const hall = page.locator(".main-hall");
  await hall
    .getByRole("button", { name: "Walk to the lift landing", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/#floor\/1\/lift$/);
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "lift-1",
  );
  await expect(hall.locator(".tour-view-still img")).toHaveAttribute(
    "src",
    "/tour/views/lift-1.webp",
  );
  await page.reload();
  await hall
    .getByRole("button", { name: "Choose a floor", exact: true })
    .press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Floor 2\b/ })
    .press("Enter");
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "floor-2",
  );
  await page.goBack();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "lift-1",
  );
  await hall.getByRole("button", { name: "Walk back", exact: true }).click();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "usindiso",
  );
});

test("low-volume passage music gives way to a room recording and returns through the door", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#fees-must-fall");
  const audio = page.locator("audio");
  await expect(audio).not.toHaveAttribute("src", /.+/);
  await page
    .getByRole("button", { name: "Play museum sound", exact: true })
    .click();
  await expect(audio).toHaveAttribute("src", "/audio/senzeni-na.mp3");
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0);
  await page
    .locator(".main-hall")
    .getByRole("button", { name: /^Enter .*Phehla.* room$/ })
    .first()
    .click();
  await expect(audio).toHaveAttribute("src", "/audio/fees-must-fall.mp3");
  await page
    .getByRole("button", { name: "Audio guide and transcript" })
    .click();
  const guide = page.getByRole("dialog");
  await expect(guide).toContainText("synthetic reading");
  await expect(guide).toContainText("21 October 2015");
  await expect(guide.getByRole("slider")).toHaveValue("45");
  await guide.getByRole("button", { name: "Play documentary excerpt" }).click();
  await expect(audio).toHaveAttribute("src", "/audio/fees-parliament.mp3");
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0);
  await guide.getByRole("button", { name: "Close audio guide" }).click();
  const room = page.locator(".topic-room");
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Walk to the doorway", exact: true })
    .click();
  await room
    .getByRole("button", { name: "Walk through the doorway", exact: true })
    .first()
    .click();
  await expect(audio).toHaveAttribute("src", "/audio/senzeni-na.mp3");
  await page.getByRole("button", { name: "Mute museum sound" }).click();
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.paused))
    .toBe(true);
});

test("the Marikana interview plays first, followed by the museum account", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#room/marikana");
  await page
    .getByRole("button", { name: "Play museum sound", exact: true })
    .click();
  const audio = page.locator("audio");
  await expect(audio).toHaveAttribute("src", "/audio/marikana-pretorius.mp3");
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThan(0);
  await audio.evaluate((a: HTMLAudioElement) => {
    a.currentTime = a.duration - 0.2;
  });
  await expect(audio).toHaveAttribute("src", "/audio/marikana.mp3");
  await page
    .getByRole("button", { name: "Back to main hall", exact: true })
    .click();
  await expect(audio).toHaveAttribute("src", "/audio/senzeni-na.mp3");
});
