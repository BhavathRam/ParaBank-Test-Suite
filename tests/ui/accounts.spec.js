const { scenario, expect } = require("../../utils/test");
const { dollars } = require("../../utils/helpers");
for (let n = 1; n <= 12; n++)
  scenario("ACC", n, async ({ setup, page, accounts, overview, transfer }) => {
    let { a, b, before } = await setup(n >= 4 && n <= 8);
    const m = await accounts.form(a);
    if (n === 3)
      return expect(page.locator("#type option")).toHaveText([
        "CHECKING",
        "SAVINGS",
      ]);
    if (n === 4) {
      expect(
        (await page.locator("#fromAccountId option").allTextContents()).sort(),
      ).toEqual([a, b].sort());
      return;
    }
    if (n >= 5 && n <= 8) {
      const target = { 5: 0, 6: m, 7: m - 1, 8: m + 1 }[n];
      await transfer.send(a, b, dollars(before[a] - target));
      await transfer.success();
      before = await overview.read();
      expect(before[a]).toBe(target);
      if (n === 5 || n === 7) {
        await accounts.open(a, "SAVINGS", false, true);
        expect(await overview.read()).toEqual(before);
        return;
      }
    }
    const type = n === 1 ? "CHECKING" : "SAVINGS";
    const id = await accounts.open(a, type, n === 12);
    if (n === 1 || n === 2) {
      await page.locator("#newAccountId").click();
      await expect(page.locator("#accountType")).toHaveText(type);
    }
    const expected = { ...before, [a]: before[a] - m, [id]: m };
    if (n === 10 || n === 11) {
      const other = await accounts.open(a, "CHECKING");
      expect(other).not.toBe(id);
      expected[a] -= m;
      expected[other] = m;
    }
    expect(await overview.read()).toEqual(expected);
  });
