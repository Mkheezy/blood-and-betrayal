import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("documentary, archive, memorial and evidence reader", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Enter exhibition" }).click();
  await expect(page).toHaveURL(/#before$/);
  await page.goto("/archive?era=Democratic");
  await page.getByRole("searchbox").fill("Marikana");
  await page.getByRole("link", { name: /16 August 2012/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Marikana.");
  await page.goto("/memorial");
  await page.getByRole("searchbox").fill("Calata");
  await page.getByRole("link", { name: /Fort Calata/ }).click();
  await expect(page.locator("h1")).toContainText("Fort Calata");
  await page.goto("/evidence/bill-of-rights");
  await page.getByRole("searchbox").fill("dignity");
  await expect(page.locator("mark").first()).toHaveText(/dignity/i);
  await page.getByRole("button", { name: "Zoom in" }).click();
});
test("geography, comparison, preferences and no horizontal document overflow", async ({
  page,
}) => {
  await page.goto("/map");
  await page.getByLabel("province", { exact: true }).selectOption("Free State");
  await expect(page.locator(".record-row")).toHaveCount(1);
  await page.goto("/then-and-now");
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("slider")).toHaveValue("51");
  await page.setViewportSize({ width: 320, height: 768 });
  await expect(page.locator(".compare-mobile").first()).toBeVisible();
  await page.getByRole("button", { name: "Open exhibition menu" }).click();
  await page.getByRole("button", { name: /Reduced motion/ }).click();
  await page.getByRole("button", { name: /Low data/ }).click();
  await page.keyboard.press("Escape");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("core pages meet automated WCAG checks", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of [
    "/",
    "/archive",
    "/museum",
    "/museum/marikana",
    "/memorial",
    "/then-and-now",
    "/accountability",
    "/evidence",
    "/network",
    "/map",
    "/corrections",
  ]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
      route,
    ).toEqual([]);
  }
});
test("reading remains available without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(
    (process.env.TEST_BASE_URL || "http://127.0.0.1:3000") + "/cases/marikana",
  );
  await expect(
    p.getByRole("heading", { name: "Marikana.", exact: true }),
  ).toBeVisible();
  await expect(
    p.getByRole("link", { name: "Marikana Commission of Inquiry" }).first(),
  ).toBeVisible();
  await ctx.close();
});
