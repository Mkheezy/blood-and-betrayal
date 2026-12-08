import { test, expect } from "@playwright/test";
test("walk, inspect the Marikana photograph and stay in the gallery", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tour = page.getByRole("region", { name: "Museum floor" });
  await expect(tour).toBeVisible({ timeout: 2500 });
  await page.getByRole("button", { name: "Walk forward" }).click();
  await expect(tour).toHaveAttribute("data-stop", "marikana");
  await page
    .getByRole("button", { name: "Inspect Marikana photograph" })
    .first()
    .click();
  const panel = page.getByRole("dialog");
  await expect(
    panel.getByRole("heading", { name: "Marikana", exact: true }),
  ).toBeVisible();
  await expect(panel.locator("img").first()).toBeVisible();
  await expect(panel.getByText(/Mgcineni Noki/).first()).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
  await page.keyboard.press("Escape");
  await expect(tour).toHaveAttribute("data-stop", "marikana");
  await expect(panel).toHaveCount(0);
});
