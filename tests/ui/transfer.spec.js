const { scenario, expect } = require("../../utils/test");
const { cents, dollars } = require("../../utils/helpers");
for (let n = 1; n <= 18; n++)
  scenario("FT", n, async ({ setup, transfer, page, overview, history }) => {
    const { a, b, before } = await setup(true);
    const amount =
      {
        2: "",
        3: "0",
        4: "-100",
        5: "ABC",
        6: "@#$",
        7: dollars(before[a] + 100),
        8: dollars(before[a]),
        9: "0.01",
        10: "0.001",
        11: dollars(before[a] + 1),
        13: "100.50",
        14: "999999999999",
      }[n] ?? "100";
    const counts = {};
    if (n >= 16)
      for (const id of [a, b]) {
        await history.open(id);
        counts[id] = await history.rows.count();
      }
    await transfer.send(a, n === 12 ? a : b, amount, n === 16);
    if ([2, 3, 4, 5, 6, 7, 10, 11, 12, 14].includes(n)) {
      await expect
        .soft(transfer.panel)
        .toContainText(
          n === 12
            ? /complete|error|same|invalid/i
            : /invalid|required|enter a|insufficient|greater|positive|cannot|must be|not enough/i,
          { timeout: 4000, useInnerText: true },
        );
      expect(await overview.read()).toEqual(before);
      return;
    }
    await transfer.success();
    if (n === 1)
      for (const value of [a, b, "100.00"])
        await expect.soft(transfer.panel).toContainText(value);
    if (n === 17) await page.reload();
    expect(await overview.read()).toEqual({
      [a]: before[a] - cents(amount),
      [b]: before[b] + cents(amount),
    });
    if (n >= 16)
      for (const id of [a, b]) {
        await history.open(id);
        await expect(history.rows).toHaveCount(counts[id] + 1);
        await expect(
          history.rows
            .filter({ hasText: /funds transfer/i })
            .filter({ hasText: "$100.00" })
            .locator("td:nth-child(" + (id === a ? 3 : 4) + ")")
            .first(),
        ).toHaveText("$100.00");
      }
  });
