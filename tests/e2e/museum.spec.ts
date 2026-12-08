import { test, expect } from "@playwright/test";

test("read the miner’s story and reveal the original memorial photograph inside the room", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const photographs: string[] = [];
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/collection/")) photographs.push(url.pathname);
    if (
      ["http:", "https:"].includes(url.protocol) &&
      url.origin !== new URL(page.url()).origin
    )
      external.push(url.origin);
  });
  await page.goto("/");
  external.length = 0;
  await page.getByRole("button", { name: "Room guide", exact: true }).click();
  await page.getByRole("button", { name: /Marikana/ }).click();
  const track = page.locator(".walk-track");
  await expect(track).toHaveAttribute("data-room", "after");
  await page.getByRole("link", { name: "Meet Mgcineni Noki" }).click();
  const reading = page.locator(".exhibition-room");
  await expect(
    reading.getByRole("heading", { name: "The man in the green blanket" }),
  ).toBeVisible();
  await reading.getByText("Source note 1", { exact: true }).click();
  await expect(
    reading.getByText(/Paragraphs 10.2–10.2.4/).first(),
  ).toBeVisible();
  await expect(
    reading.getByText(/This photograph shows two women grieving/),
  ).toBeVisible();
  expect(photographs).toEqual([]);
  await reading.getByRole("button", { name: "Reveal photograph" }).click();
  const photograph = reading.locator(".collection-original img");
  await expect(photograph).toHaveAttribute(
    "src",
    "/collection/marikana-memorial.jpg",
  );
  await expect
    .poll(() =>
      photograph.evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(photographs).toEqual(["/collection/marikana-memorial.jpg"]);
  await reading.getByRole("button", { name: "Hide photograph" }).click();
  await expect(photograph).toHaveCount(0);
  expect(external).toEqual([]);
  await page.getByRole("link", { name: /Return to the gallery/ }).click();
  const panel = page.getByRole("dialog");
  await page.getByRole("button", { name: "View photograph" }).click();
  await expect(panel.getByRole("heading", { name: "Marikana", exact: true })).toBeVisible();
  await expect(
    panel.getByRole("button", { name: "Reveal photograph" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  for (const [room, id] of [
    ["life-esidimeni", "esidimeni-protest"],
    ["babita-deokaran", "deokaran-vigil"],
  ]) {
    await page.getByRole("button", { name: "Next room" }).click();
    await expect(track).toHaveAttribute("data-room", room);
    await page.getByRole("button", { name: "View photograph" }).click();
    await expect(
      panel.getByRole("button", { name: "Reveal photograph" }),
    ).toBeVisible();
    expect(photographs).not.toContain("/collection/" + id + ".jpg");
    await panel.getByRole("button", { name: "Reveal photograph" }).click();
    await expect(panel.locator(".collection-original img")).toHaveAttribute(
      "src",
      "/collection/" + id + ".jpg",
    );
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Next room" }).click();
  await expect(track).toHaveAttribute("data-room", "gnu");
  await page.getByRole("button", { name: "Next room" }).click();
  await expect(track).toHaveAttribute("data-room", "people");
  await page.getByRole("button", { name: "Read their stories" }).click();
  await expect(
    panel.getByRole("link", { name: "Mgcineni Noki" }),
  ).toBeVisible();
});
test("visit the Sharpeville and Soweto rooms on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#sharpeville");
  await expect(page.locator(".walk-position")).toContainText("Sharpeville");
  await page.getByRole("link", { name: "Read the story" }).click();
  await expect(page.locator(".reading-cemetery img")).toHaveAttribute(
    "src",
    "/media/graves.webp",
  );
  await page.getByRole("link", { name: /Return to the gallery/ }).click();
  await page.evaluate(() => window.scrollBy(0, innerHeight * 0.88));
  await expect(page.locator(".walk-position")).toContainText("Soweto");
  await expect(
    page.getByRole("link", { name: "Read the story" }),
  ).toBeInViewport();
});
test("read and opt in to the photograph with JavaScript disabled", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const seen: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/collection/")) seen.push(r.url());
    });
    await page.goto(
      (process.env.TEST_BASE_URL || "http://127.0.0.1:3000") + "/",
    );
    await page
      .locator("#read-after")
      .getByRole("link", { name: /Read the story and inspect/ })
      .click();
    await expect(
      page.getByRole("heading", { name: "The man in the green blanket" }),
    ).toBeVisible();
    expect(seen).toEqual([]);
    await page.getByRole("button", { name: "Reveal photograph" }).click();
    await expect(page.locator(".collection-original img")).toBeVisible();
    await expect(page.getByText(/GovernmentZA/).first()).toBeVisible();
    await page.getByRole("link", { name: "Hide photograph" }).click();
    await expect(page.locator(".collection-original img")).toHaveCount(0);
  } finally {
    await context.close();
  }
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

test("walk from the Soweto exhibit into its reading and back to the same room", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#soweto");
  await expect(page.locator(".walk-position")).toContainText("Soweto");
  await page.getByRole("link", { name: "Read the story" }).click();
  await expect(page).toHaveURL(/\/museum\/soweto$/);
  await expect(
    page.getByRole("heading", {
      name: "What language would a child learn in?",
    }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: /Return to the gallery/ })
    .first()
    .click();
  await expect(page.locator(".walk-position")).toContainText("Soweto");
});

test("a visitor can mount a revealed print on the wall and leave it behind", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#marikana");
  const track = page.locator(".walk-track");
  await page
    .getByRole("button", { name: "View photograph", exact: true })
    .click();
  await page.getByRole("button", { name: "Reveal photograph" }).click();
  await page
    .getByRole("button", { name: "View on the gallery wall" })
    .click({ timeout: 3000 });
  await expect(track).toHaveAttribute("data-mounted", "marikana-memorial");
  await expect(page.locator(".gallery-wall-print")).toBeVisible();
  await page.getByRole("button", { name: "Inspect One week afterwards" }).click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Hide photograph" }).click();
  await expect(page.locator(".gallery-wall-print")).toHaveCount(0);
  await panel.getByRole("button", { name: "Reveal photograph" }).click();
  await panel.getByRole("button", { name: "View on the gallery wall" }).click();
  await expect(track).toHaveAttribute("data-mounted", "marikana-memorial");
  await page.getByRole("button", { name: "Next room" }).click();
  await expect(track).toHaveAttribute("data-room", "life-esidimeni");
  await expect(page.locator(".gallery-wall-print")).toHaveCount(0);
  await page.getByRole("button", { name: "Previous room" }).click();
  await expect(
    page.getByRole("button", { name: "View photograph", exact: true }),
  ).toBeVisible();
});
