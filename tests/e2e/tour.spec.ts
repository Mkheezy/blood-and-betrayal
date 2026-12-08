import { test, expect } from "@playwright/test";
test.use({
  reducedMotion: "no-preference",
  viewport: { width: 960, height: 650 },
  launchOptions: {
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--no-sandbox",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "--disable-dev-shm-usage",
    ],
  },
});

test("the framed hall photograph leads into the room and back to the same hall stop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const floor = page.getByRole("region", { name: "Museum floor" });
  await page.getByRole("button", { name: "Walk forward" }).click();
  await expect(floor).toHaveAttribute("data-stop", "marikana");

  // Use the photograph itself, even when an additional transport button is present.
  await floor
    .locator(".static-work:visible")
    .and(
      floor.getByRole("button", { name: "Enter Marikana room", exact: true }),
    )
    .click();
  const room = page.locator('.topic-room[data-room="marikana"]');
  const stage = room.locator(".topic-room-stage");
  await expect(stage).toHaveAttribute("data-station", "overview");
  await expect(page).toHaveURL(/\/#room\/marikana$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await room.getByRole("button", { name: "Next work", exact: true }).click();
  await expect(stage).not.toHaveAttribute("data-station", "overview");
  const station = await stage.getAttribute("data-station");
  await room
    .getByRole("button", { name: "Read wall label", exact: true })
    .click();
  const label = page.locator("dialog[open]");
  await expect(label.getByRole("heading").first()).toBeVisible();
  await expect(label.locator('img[src="/tour/marikana.png"]')).toBeVisible();
  await expect(label.getByText(/Mgcineni Noki/).first()).toBeVisible();
  await label
    .locator("summary")
    .filter({ hasText: /^Sources/ })
    .click();
  await expect(label.locator("details[open]").first()).toContainText(
    "https://",
  );
  await label
    .getByRole("button", { name: "Close wall label", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-station", station!);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await room
    .getByRole("button", { name: "Back to main hall", exact: true })
    .click();
  await expect(floor).toBeVisible();
  await expect(floor).toHaveAttribute("data-stop", "marikana");
  await expect(page).toHaveURL(/\/#marikana$/);

  await page.getByRole("button", { name: "Return to the entrance" }).click();
  await expect(floor).toHaveAttribute("data-stop", "entrance");
  await floor
    .locator(".static-work:visible")
    .and(floor.getByRole("button", { name: "Enter Marikana room", exact: true }))
    .click();
  await expect(page.locator(".topic-room")).toBeVisible();
  await page.goBack();
  await expect(floor).toBeVisible();
  await expect(floor).toHaveAttribute("data-stop", "entrance");
  await expect(page).toHaveURL(/\/#entrance$/);
});

test("a room can be bookmarked and hall-to-room navigation supports browser history", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#room/deokaran");
  const room = page.locator('.topic-room[data-room="deokaran"]');
  await expect(room).toBeVisible();
  await page.reload();
  await expect(room.locator(".topic-room-stage")).toHaveAttribute(
    "data-station",
    "overview",
  );

  await page.goto("/#deokaran");
  const floor = page.getByRole("region", { name: "Museum floor" });
  await expect(floor).toHaveAttribute("data-stop", "deokaran");
  await page
    .getByRole("button", { name: "Enter Babita Deokaran room", exact: true })
    .first()
    .click();
  await expect(room).toBeVisible();
  await page.goBack();
  await expect(floor).toBeVisible();
  await expect(floor).toHaveAttribute("data-stop", "deokaran");
  await expect(page).toHaveURL(/\/#deokaran$/);
  await page.goForward();
  await expect(room).toBeVisible();
});

test("clicking the photograph in the 3D room returns to the same camera after reading", async ({
  page,
}) => {
  await page.goto("/#room/marikana");
  const stage = page.locator(".topic-room-stage");
  await expect(stage).toHaveAttribute("data-station", "overview");
  const canvas = stage.locator('.topic-room-world[data-ready="true"] canvas');
  await expect(canvas).toBeVisible({ timeout: 30000 });
  const options = {
    style:
      ".room-pin,.room-hud,.room-instruction { visibility:hidden !important; }",
  };
  const entrance = await canvas.screenshot(options);
  await stage.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => (await canvas.screenshot(options)).equals(entrance))
    .toBe(false);
  const before = await canvas.screenshot(options);
  const hit = await stage.locator(".topic-room-world").evaluate((world) => {
    world.dispatchEvent(new Event("tour-snapshot"));
    const spots: { index: number; polygon: number[][] }[] = JSON.parse(
      world.dataset.hotspots!,
    );
    const polygon = spots.find((spot) => spot.index === 0)!.polygon;
    const cx = polygon.reduce((sum, p) => sum + p[0], 0) / polygon.length;
    const cy = polygon.reduce((sum, p) => sum + p[1], 0) / polygon.length;
    return { x: cx * world.clientWidth, y: cy * world.clientHeight };
  });
  await canvas.click({ position: hit });
  const label = page.locator("dialog[open]");
  await expect(label.locator('img[src="/tour/marikana.png"]')).toBeVisible();
  await label
    .getByRole("button", { name: "Close wall label", exact: true })
    .click();
  await expect(label).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-station", "overview");
  expect((await canvas.screenshot(options)).equals(before)).toBe(true);
});
