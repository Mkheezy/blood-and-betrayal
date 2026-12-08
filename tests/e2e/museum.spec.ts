import { test, expect } from "@playwright/test";

test("a visitor can walk with the keyboard and use a photograph without a reveal gate", async ({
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
    .getByRole("button", { name: "Open wall photograph of Marikana" })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .locator('.reader-print img[src="/tour/marikana.png"]'),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /reveal photograph/i }),
  ).toHaveCount(0);
  await page.getByText("Sources & photograph credit", { exact: true }).click();
  await expect(page.locator(".tour-references ol")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  await expect(floor).toHaveAttribute("data-stop", "entrance");
});
test("a browser without WebGL retains the camera viewpoints and active photographs", async ({
  page,
}) => {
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
  await page.goto("/#life-esidimeni");
  await expect(page.locator(".tour-stage")).toHaveAttribute(
    "data-mode",
    "still",
  );
  await expect(page.locator(".tour-view-still img")).toHaveAttribute(
    "src",
    "/tour/views/esidimeni.webp",
  );
  expect(
    await page
      .locator(".tour-view-still img")
      .evaluate((i) => (i as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(100);
  await page
    .getByRole("button", { name: "Inspect print", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Life Esidimeni", exact: true }),
  ).toBeVisible();
});
