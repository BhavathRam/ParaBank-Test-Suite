const { scenario, expect } = require("../../utils/test");
const { cents, dollars } = require("../../utils/helpers");
for (let n = 1; n <= 18; n++)
  scenario("BP", n, async ({ setup, bills, overview, history }) => {
    const { a, before } = await setup();
    const blank = Object.fromEntries(
      Object.keys(require("../../utils/testData").payee).map((k) => [k, ""]),
    );
    const changes = {
      2: blank,
      3: { name: "" },
      4: { "address.street": "" },
      5: { phone: "ABC123" },
      6: { verify: "222222" },
      7: { accountNumber: "abc" },
    }[n];
    const amount =
      {
        2: "",
        8: "",
        9: "0",
        10: "-50",
        11: "ABC",
        12: dollars(before[a] + 100),
        13: dollars(before[a]),
        14: "0.01",
        15: "50.75",
      }[n] ?? "50";
    await bills.pay(a, amount, changes, n === 17);
    if (n >= 2 && n <= 12) {
      const error = bills.panel.locator(".error:visible");
      await expect.soft(error.first()).toContainText(
        {
          3: /payee/i,
          4: /address/i,
          5: /phone/i,
          6: /match/i,
          7: /account|valid/i,
          8: /amount/i,
        }[n] || /required|valid|amount|insufficient|error/i,
        { timeout: 4000 },
      );
      if (n === 2) expect(await error.count()).toBeGreaterThanOrEqual(8);
      expect(await overview.read()).toEqual(before);
      return;
    }
    await bills.success();
    if (n === 1)
      for (const value of [a, "Electricity Services", "50.00"])
        await expect(bills.panel).toContainText(value);
    expect(await overview.read()).toEqual({ [a]: before[a] - cents(amount) });
    if (n >= 17) {
      await history.open(a);
      await expect(
        history.rows
          .filter({ hasText: "Electricity Services" })
          .locator("td:nth-child(3)"),
      ).toHaveText(["$50.00"]);
    }
  });
