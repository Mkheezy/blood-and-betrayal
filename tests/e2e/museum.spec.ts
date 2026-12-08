import { test, expect } from "@playwright/test";

test("keyboard visitors can enter the room, move between prints and resume after reading", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const floor = page.getByRole("region", { name: "Museum floor" });
  await expect(floor).toHaveAttribute("data-mode", "still");
  await floor.focus();
  await page.keyboard.press("ArrowUp");
  await expect(floor).toHaveAttribute("data-stop", "marikana");
  await page
    .getByRole("button", { name: "Enter Marikana room", exact: true })
    .first()
    .press("Enter");
  const room = page.locator(".topic-room");
  const stage = room.locator(".topic-room-stage");
  await expect(stage).toHaveAttribute("data-station", "overview");
  await stage.focus();
  await page.keyboard.press("ArrowUp");
  await expect(stage).not.toHaveAttribute("data-station", "overview");
  const first = await stage.getAttribute("data-station");
  await page.keyboard.press("ArrowUp");
  await expect(stage).not.toHaveAttribute("data-station", first!);
  const second = await stage.getAttribute("data-station");
  const read = room.getByRole("button", {
    name: "Read wall label",
    exact: true,
  });
  await read.press("Enter");
  const label = page.locator("dialog[open]");
  await expect(label).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(stage).toHaveAttribute("data-station", second!);
  await page.keyboard.press("Escape");
  await expect(label).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-station", second!);
  await page.keyboard.press("ArrowDown");
  await expect(stage).toHaveAttribute("data-station", first!);
  await page.keyboard.press("Escape");
  await expect(floor).toBeVisible();
  await expect(floor).toHaveAttribute("data-stop", "marikana");
});

for (const fallback of ["WebGL unavailable", "data saver"] as const) {
  test(
    fallback +
      " retains the room camera and lets visitors inspect individual works",
    async ({ page }) => {
      if (fallback === "WebGL unavailable") {
        await page.addInitScript(() => {
          const native = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (
            this: HTMLCanvasElement,
            type: string,
            ...rest: unknown[]
          ) {
            if (type.includes("webgl")) return null;
            return Reflect.apply(native, this, [type, ...rest]);
          } as typeof native;
        });
      } else {
        await page.addInitScript(() => {
          Object.defineProperty(navigator, "connection", {
            configurable: true,
            value: { saveData: true },
          });
        });
      }
      await page.goto("/#life-esidimeni");
      const floor = page.getByRole("region", { name: "Museum floor" });
      await expect(floor).toHaveAttribute("data-mode", "still");
      const hallPhoto = floor.locator(".tour-view-still img");
      await expect(hallPhoto).toHaveAttribute(
        "src",
        "/tour/views/esidimeni.webp",
      );
      await expect
        .poll(() => hallPhoto.evaluate((i: HTMLImageElement) => i.naturalWidth))
        .toBeGreaterThan(100);
      await page
        .getByRole("button", { name: "Enter Life Esidimeni room", exact: true })
        .first()
        .click();
      const room = page.locator('.topic-room[data-room="esidimeni"]');
      const stage = room.locator(".topic-room-stage");
      const overview = stage.locator('img[src="/rooms/views/esidimeni.webp"]');
      await expect(overview).toBeVisible();
      await expect
        .poll(() => overview.evaluate((i: HTMLImageElement) => i.naturalWidth))
        .toBeGreaterThan(100);
      if (fallback === "WebGL unavailable") {
        await stage
          .locator(".static-work:visible")
          .and(
            stage.getByRole("button", {
              name: "Read The families outside the department",
              exact: true,
            }),
          )
          .click();
        const label = page.locator("dialog[open]");
        await expect(
          label.locator('img[src="/collection/esidimeni-protest.jpg"]'),
        ).toBeVisible();
        await label
          .getByRole("button", { name: "Close wall label", exact: true })
          .click();
        await expect(stage).toHaveAttribute("data-station", "overview");
      }
      await room
        .getByRole("button", { name: "Next work", exact: true })
        .click();
      await expect(stage).not.toHaveAttribute("data-station", "overview");
      await room
        .getByRole("button", { name: "Read wall label", exact: true })
        .click();
      const label = page.locator("dialog[open]");
      const image = label.locator(
        'img[src="/collection/esidimeni-protest.jpg"]',
      );
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth))
        .toBeGreaterThan(100);
    },
  );
}
