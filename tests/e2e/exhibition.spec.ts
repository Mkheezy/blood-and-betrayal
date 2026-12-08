import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("previous public paths return to their exhibit inside the tour", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [url, id] of [
    ["/museum/marikana", "marikana"],
    ["/memorial/joseph-gumede", "esidimeni"],
    ["/archive", "entrance"],
    ["/museum/biko", "biko"],
    ["/cases/mido-macia", "mido-macia"],
    ["/museum/sharpeville", "sharpeville"],
    ["/cases/mthokozisi-ntumba", "mthokozisi-ntumba"],
    ["/museum/photograph/deokaran-vigil", "deokaran"],
  ]) {
    await page.goto(url);
    await expect(page).toHaveURL(new RegExp("/#" + id + "$"));
    await expect(
      page.getByRole("region", { name: "Museum floor" }),
    ).toHaveAttribute("data-stop", id);
  }
});

const rooms: [string, string, number?][] = [
  ["Marikana", "marikana"],
  ["Andries Tatane", "andries-tatane"],
  ["Phehla", "fees-must-fall"],
  ["Life Esidimeni", "esidimeni"],
  ["KwaThema", "kwathema-2019"],
  ["Lethole", "thembisa-hospital"],
  ["Deokaran", "deokaran"],
  ["Usindiso", "usindiso"],
  ["Biko", "biko", 2],
  ["Macia", "mido-macia", 2],
  ["PEBCO", "pebco-three", 2],
  ["Khosa", "collins-khosa", 2],
  ["Sharpeville", "sharpeville", 3],
  ["Ntumba", "mthokozisi-ntumba", 3],
];

for (const [name, id, level = 1] of rooms) {
  test(
    "a phone visitor can reach every station in the " + name + " room",
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(level === 1 ? "/" : "/#floor/" + level);
      await page
        .getByRole("button", { name: "Floor plan", exact: true })
        .click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: new RegExp(name) })
        .click();
      await expect(
        page.getByRole("region", { name: "Museum floor" }),
      ).toHaveAttribute("data-stop", id);
      await page
        .getByRole("button", {
          name: new RegExp("^Enter .*" + name + ".* room$"),
        })
        .first()
        .click();

      const room = page.locator(`.topic-room[data-room="${id}"]`);
      const stage = room.locator(".topic-room-stage");
      await expect(stage).toHaveAttribute("data-station", "overview");
      const overview = stage.locator(`img[src="/rooms/views/${id}.webp"]`);
      await expect(overview).toBeVisible();
      await expect
        .poll(() => overview.evaluate((el: HTMLImageElement) => el.currentSrc))
        .toMatch(new RegExp("/" + id + "-small.webp$"));
      const contents = room.getByRole("button", {
        name: "Room contents",
        exact: true,
      });
      await contents.click();
      const links = page.locator(
        'button[data-station-link]:not([data-station-link="overview"]):not([data-station-link="exit"])',
      );
      const stations = await links.evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute("data-station-link")!),
      );
      const photos = new Set<string>();
      const labels = new Set<string>();
      let pairedLabel = false;
      for (const station of stations) {
        await page.locator(`button[data-station-link="${station}"]`).click();
        await expect(stage).toHaveAttribute("data-station", station);
        await room
          .getByRole("button", { name: "Read wall label", exact: true })
          .click();
        const label = page.locator("dialog[open]");
        await expect(label).toBeVisible();
        const heading = label.getByRole("heading").first();
        await expect(heading).toBeVisible();
        labels.add(await heading.innerText());
        if (
          await label.getByRole("button", { name: /^Visit .+ room$/ }).count()
        )
          pairedLabel = true;
        await label
          .locator("summary")
          .filter({ hasText: /^Sources/ })
          .click();
        await expect(label.locator("details[open]").first()).toContainText(
          "https://",
        );
        const image = label.locator("figure img").first();
        if (await image.count()) {
          await expect(image).toBeVisible();
          await expect
            .poll(() => image.evaluate((i: HTMLImageElement) => i.naturalWidth))
            .toBeGreaterThan(100);
          photos.add((await image.getAttribute("src"))!);
          await expect(label.locator("figcaption").first()).toHaveText(/\S/);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await label
          .getByRole("button", { name: "Close wall label", exact: true })
          .click();
        await expect(stage).toHaveAttribute("data-station", station);
        await contents.click();
        await expect(
          page.locator(`button[data-station-link="${station}"]`),
        ).toHaveAttribute("aria-current", "location");
      }
      expect(photos.size).toBeGreaterThanOrEqual(level === 1 ? 3 : 2);
      expect(labels.size).toBe(stations.length);
      if (level > 1)
        expect(
          pairedLabel,
          "The comparative label should lead to its partner room",
        ).toBe(true);
      await page.locator('button[data-station-link="overview"]').click();
      await expect(stage).toHaveAttribute("data-station", "overview");
      await room
        .getByRole("button", { name: "Back to main hall", exact: true })
        .click();
      await expect(
        page.getByRole("region", { name: "Museum floor" }),
      ).toHaveAttribute("data-stop", id);
    },
  );
}

test("the floor, floor plan, room, room contents and wall label pass accessibility checks", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#marikana");
  const check = async () => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  };
  await expect(
    page.getByRole("region", { name: "Museum floor" }),
  ).toHaveAttribute("data-mode", "still");
  await check();
  await page.getByRole("button", { name: "Floor plan", exact: true }).click();
  await check();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Enter Marikana room", exact: true })
    .first()
    .click();
  const room = page.locator('.topic-room[data-room="marikana"]');
  await expect(room).toBeVisible();
  await check();
  await room
    .getByRole("button", { name: "Room contents", exact: true })
    .click();
  await expect(
    page.locator('button[data-station-link="overview"]'),
  ).toBeVisible();
  await check();
  await page.keyboard.press("Escape");
  await room.getByRole("button", { name: "Next work", exact: true }).click();
  await room
    .getByRole("button", { name: "Read wall label", exact: true })
    .click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await check();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("each room contains its photographs, individual labels and sources in server-rendered HTML", async ({
    page,
  }) => {
    await page.goto("/#thembisa-hospital");
    const exhibition = page.locator(".tour-without-js");
    await expect(exhibition).toBeVisible();
    for (const [, id, level = 1] of rooms) {
      const room = exhibition.locator(`article[id="${id}"]`);
      if (level > 1)
        await expect(
          room.getByRole("link", { name: /^Visit .+ room$/ }),
        ).toHaveAttribute("href", /^#room\//);
      const stations = room.locator("[data-station]");
      const count = await stations.count();
      expect(count, id).toBeGreaterThanOrEqual(3);
      const sources = new Set(
        await stations
          .locator("img")
          .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("src"))),
      );
      expect(sources.size, id).toBeGreaterThanOrEqual(level === 1 ? 3 : 2);
      for (const station of await stations.all()) {
        await expect(station.locator("p").first()).toHaveText(/\S/);
        await expect(station.locator("details").first()).toContainText(
          "https://",
        );
      }
    }
    const hospital = exhibition.locator('article[id="thembisa-hospital"]');
    await expect(hospital).toContainText(/Albert Lethole accompanied/);
    const source = hospital.locator("[data-station] details").first();
    await source.locator("summary").click();
    await expect(source.locator("ol")).toBeVisible();
    await expect(hospital.locator("[data-station] img").first()).toBeVisible();
  });
});
