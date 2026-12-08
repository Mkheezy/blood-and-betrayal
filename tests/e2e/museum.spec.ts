import { test, expect } from "@playwright/test";

test("walk directly to a room, inspect its evidence and continue on foot", async ({
  page,
}) => {
  // Still mode also tests that the semantic room controls work without a 3D canvas.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const external: string[] = [];
  page.on("request", (r) => {
    if (/gettyimages|dailymaverick|theguardian/.test(r.url()))
      external.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Room guide", exact: true }).click();
  await page.getByRole("button", { name: /05 Marikana/ }).click();
  await expect(page.locator(".walk-track")).toHaveAttribute(
    "data-room",
    "after",
  );
  await expect(page.locator(".walk-world canvas")).toHaveCount(0);
  await page
    .getByRole("button", { name: "View aftermath photographs" })
    .click();
  await expect(page.getByText("Graphic historical material")).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: /View the photograph of the fallen miners/,
    }),
  ).toHaveAttribute("href", /150412055$/);
  expect(external).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Next room" }).click();
  await expect(page.locator(".walk-track")).toHaveAttribute(
    "data-room",
    "people",
  );
  await page.getByRole("button", { name: "Read their stories" }).click();
  await expect(page.getByRole("link", { name: "Steve Biko" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Previous room" }).click();
  await expect(page.locator(".walk-track")).toHaveAttribute(
    "data-room",
    "after",
  );
});
test("native scroll and direct room URLs work on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#sharpeville");
  await expect(page.locator(".walk-position")).toContainText("Sharpeville");
  await page
    .getByRole("button", { name: "View aftermath photographs" })
    .click();
  await expect(
    page.getByRole("link", { name: /See the Sharpeville photograph/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.evaluate(() => window.scrollBy(0, innerHeight * 0.88));
  await expect(page.locator(".walk-position")).toContainText("The first vote");
  await expect(
    page.getByRole("button", { name: "Inspect this exhibit" }),
  ).toBeInViewport();
});
test("the text-only museum includes room captions and public sources", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.TEST_BASE_URL || "http://127.0.0.1:3000") + "/");
  await expect(
    page.getByRole("heading", { name: "Marikana", exact: true }),
  ).toBeVisible();
  const room = page.locator("#read-after");
  await room.locator("summary").click();
  await expect(room.getByRole("link", { name: /fallen miners/ })).toBeVisible();
  await context.close();
});

test("a browser without WebGL can walk using the silent film", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      name: string,
      ...args: unknown[]
    ) {
      if (name.includes("webgl")) return null;
      return Reflect.apply(getContext, this, [name, ...args]);
    } as typeof getContext;
  });
  await page.goto("/");
  const film = page.locator("video.walk-film");
  await expect(film).toHaveAttribute("data-ready", "true");
  await page.evaluate(() => window.scrollBy(0, innerHeight * 1.8));
  await expect
    .poll(() => film.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(1.5);
});
