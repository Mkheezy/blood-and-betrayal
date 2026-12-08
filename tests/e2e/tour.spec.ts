import { test, expect, type Locator } from "@playwright/test";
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

async function clickProjectedWork(
  world: Locator,
  key: "hotspots" | "plaques",
  index: number,
) {
  const canvas = world.locator("canvas");
  await canvas.waitFor({ timeout: 45000 });
  const point = await world.evaluate(
    (host, { key, index }) => {
      host.dispatchEvent(new Event("tour-snapshot"));
      const spots: { index: number; polygon: number[][] }[] = JSON.parse(
        host.dataset[key]!,
      );
      const hit = spots.find((spot) => spot.index === index);
      if (!hit) throw new Error("No visible " + key + " at exhibit " + index);
      const { polygon } = hit;
      const cx = polygon.reduce((sum, [x]) => sum + x, 0) / polygon.length;
      const cy = polygon.reduce((sum, [, y]) => sum + y, 0) / polygon.length;
      return { x: cx * host.clientWidth, y: cy * host.clientHeight };
    },
    { key, index },
  );
  await canvas.click({ position: point });
}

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
    .and(
      floor.getByRole("button", { name: "Enter Marikana room", exact: true }),
    )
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
  await clickProjectedWork(stage.locator(".topic-room-world"), "hotspots", 0);
  const label = page.locator("dialog[open]");
  await expect(label.locator('img[src="/tour/marikana.png"]')).toBeVisible();
  await label
    .getByRole("button", { name: "Close wall label", exact: true })
    .click();
  await expect(label).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-station", "overview");
  expect((await canvas.screenshot(options)).equals(before)).toBe(true);
});

test("the actual lift and doorway accept clicks on the 3D geometry", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  const hall = page.locator(".main-hall");
  const hallWorld = hall.locator('.tour-world[data-ready="true"]');
  await hallWorld.locator("canvas").waitFor({ timeout: 45000 });
  const panel = await hallWorld.evaluate((host) => {
    host.dispatchEvent(new Event("tour-snapshot"));
    const polygons: number[][][] = JSON.parse(host.dataset.lift!);
    const polygon =
      polygons.find((p) =>
        p.every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1),
      ) ?? polygons[0];
    if (!polygon?.length)
      throw new Error("No physical lift panel visible at the museum entrance");
    return {
      x:
        (polygon.reduce((sum, [x]) => sum + x, 0) * host.clientWidth) /
        polygon.length,
      y:
        (polygon.reduce((sum, [, y]) => sum + y, 0) * host.clientHeight) /
        polygon.length,
    };
  });
  await hallWorld.locator("canvas").click({ position: panel });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Floor 2\b/i })
    .click();
  await expect(page).toHaveURL(/\/#floor\/2$/);
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "floor-2",
  );
  await hall.getByRole("button", { name: "Floor plan", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Steve Biko/ })
    .click();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "biko",
  );
  await hall
    .getByRole("button", { name: "Enter Steve Biko room", exact: true })
    .first()
    .click();
  const room = page.locator('.topic-room[data-room="biko"]');
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .click();
  await page.locator("dialog[open] [data-room-doorway]").click();
  const world = room.locator(
    '.topic-room-stage[data-station="exit"] .topic-room-world[data-ready="true"]',
  );
  await world.locator("canvas").waitFor({ timeout: 45000 });
  const exit = await world.evaluate((host) => {
    host.dispatchEvent(new Event("tour-snapshot"));
    const door: { polygon: number[][] } | null = JSON.parse(host.dataset.door!);
    if (!door)
      throw new Error("The room doorway did not project onto its exit camera");
    return {
      x:
        (door.polygon.reduce((sum, [x]) => sum + x, 0) * host.clientWidth) /
        door.polygon.length,
      y:
        (door.polygon.reduce((sum, [, y]) => sum + y, 0) * host.clientHeight) /
        door.polygon.length,
    };
  });
  await world.locator("canvas").click({ position: exit });
  await expect(hall).toBeVisible();
  await expect(hall.locator(".tour-stage")).toHaveAttribute(
    "data-stop",
    "biko",
  );
});

test("selecting an actual wall plaque in each space opens its readable text", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/#marikana");
  const hall = page.locator(".main-hall");
  await clickProjectedWork(
    hall.locator('.tour-world[data-ready="true"]'),
    "plaques",
    0,
  );
  const label = page.locator("dialog[open]");
  await expect(label).toContainText("Full frame at 00:18.240");
  await page.keyboard.press("Escape");
  await hall
    .getByRole("button", { name: "Enter Marikana room", exact: true })
    .first()
    .click();
  const room = page.locator('.topic-room[data-room="marikana"]');
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .click();
  await page
    .locator('dialog[open] [data-station-link="opening-print"]')
    .click();
  await clickProjectedWork(
    room.locator('.topic-room-world[data-ready="true"]'),
    "plaques",
    0,
  );
  await expect(label).toContainText("Mgcineni Noki");
});
