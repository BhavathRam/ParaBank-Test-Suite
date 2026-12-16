const { scenario, expect } = require("../../utils/test");
const { cents } = require("../../utils/helpers");
for (const n of [1, 2, 3, 4, 19, 20])
  scenario("AO", n, async ({ setup, overview, history, page }) => {
    if (n === 20) {
      await overview.go("overview");
      await expect(page.locator("#loginPanel,.error").first()).toBeVisible();
      return expect(page.locator("#accountTable a")).toHaveCount(0);
    }
    const { a, b, before } = await setup(true);
    if (n === 1) {
      for (const id of [a, b]) {
        expect(id).toMatch(/^\d+$/);
        expect(overview.available[id]).toBeGreaterThanOrEqual(0);
      }
    }
    if (n === 2) expect(before[b]).toBeGreaterThan(0);
    if (n === 3) expect(overview.total).toBe(before[a] + before[b]);
    if (n === 4) {
      await history.open(b);
      await expect(page.locator("#accountType")).toHaveText("SAVINGS");
      expect(cents(await page.locator("#balance").innerText())).toBe(before[b]);
      expect(cents(await page.locator("#availableBalance").innerText())).toBe(
        overview.available[b],
      );
    }
    if (n === 19) expect(await overview.read(true)).toEqual(before);
  });
