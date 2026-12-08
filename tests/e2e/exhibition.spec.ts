import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("previous public paths return to their exhibit inside the tour", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [url, id] of [
    ["/museum/marikana", "marikana"],
    ["/memorial/joseph-gumede", "esidimeni"],
    ["/archive", "entrance"],
    ["/museum/photograph/deokaran-vigil", "deokaran"],
  ]) {
    await page.goto(url);
    await expect(page).toHaveURL(new RegExp("/#" + id + "$"));
    await expect(
      page.getByRole("region", { name: "Museum floor" }),
    ).toHaveAttribute("data-stop", id);
  }
});
test("phone visitors can reach each new exhibit with the floor plan and read on site", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [name, id] of [
    [/Phehla/, "fees-must-fall"],
    [/Lethole/, "thembisa-hospital"],
    [/KwaThema/, "kwathema-2019"],
  ]) {
    await page.getByRole("button", { name: "Floor plan", exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: name as RegExp })
      .click();
    await expect(page.locator(".tour-stage")).toHaveAttribute(
      "data-stop",
      id as string,
    );
    await page
      .getByRole("button", { name: "Inspect print", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").locator(".tour-prose p").first(),
    ).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Close and return to tour" })
      .click();
  }
});
test("museum floor, plan and photograph label pass automated accessibility checks", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#marikana");
  for (const destination of ["floor", "plan", "reading"]) {
    if (destination === "plan")
      await page
        .getByRole("button", { name: "Floor plan", exact: true })
        .click();
    if (destination === "reading")
      await page
        .getByRole("button", { name: "Inspect print", exact: true })
        .click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
    if (destination !== "floor") await page.keyboard.press("Escape");
  }
});
test("the same wall prints and stories remain on one page without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const p = await context.newPage();
  await p.goto(
    (process.env.TEST_BASE_URL || "http://127.0.0.1:3000") +
      "/#thembisa-hospital",
  );
  const work = p.locator(".tour-without-js #thembisa-hospital");
  await expect(work.locator("img")).toBeVisible();
  await work.locator("summary").click();
  await expect(work.getByText(/Albert Lethole accompanied/)).toBeVisible();
  await context.close();
});
