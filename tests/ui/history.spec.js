const { scenario, expect } = require("../../utils/test");
const { cents } = require("../../utils/helpers");
const dateText = (date) =>
  [date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCFullYear()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
for (let n = 5; n <= 18; n++)
  scenario("AO", n, async ({ setup, history: h, transfer, page }) => {
    const { a, b } = await setup(true);
    await transfer.send(a, b, "100");
    await transfer.success();
    const account = n === 7 ? b : a;
    await h.open(account);
    const row = h.rows
      .filter({ hasText: /funds transfer/i })
      .filter({ hasText: "$100.00" })
      .first();
    await expect(row).toBeVisible();
    const [date, description, debit] = await row.locator("td").allInnerTexts();
    const [month, day, year] = date.split(/[-/]/).map(Number);
    const current = new Date(Date.UTC(year, month - 1, day)),
      today = dateText(current);
    const yesterday = dateText(new Date(+current - 86400000));
    const id = (await row.locator("a").getAttribute("href")).match(
      /id=(\d+)/i,
    )[1];
    if (n === 5) {
      expect(today).toMatch(/^\d\d-\d\d-\d{4}$/);
      expect(cents(debit)).toBe(10000);
      return;
    }
    if (n <= 9) {
      if (n === 6 || n === 9)
        await h.filter("#month", {
          label: new Date(
            Date.UTC(2025, n === 6 ? month - 1 : month, 1),
          ).toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
        });
      else
        await h.filter("#transactionType", {
          label: n === 7 ? "Credit" : "Debit",
        });
      if (n === 9) return expect(h.rows).toHaveCount(0);
      await expect(row).toBeVisible();
      for (const r of await h.rows.all()) {
        const cells = await r.locator("td").allInnerTexts();
        if (n === 6) expect(Number(cells[0].slice(0, 2))).toBe(month);
        else {
          expect(cents(cells[n === 7 ? 3 : 2])).toBeGreaterThan(0);
          expect(cells[n === 7 ? 2 : 3].trim()).toBe("");
        }
      }
      return;
    }
    if (n === 10) {
      await row.locator("a").click();
      for (const value of [id, date, description, "Debit", "$100.00"])
        await expect(h.panel).toContainText(value, { ignoreCase: true });
      return;
    }
    if (n <= 12)
      await h.search(a, "Id", { transactionId: n === 11 ? id : "999999999" });
    else if (n === 13 || n === 18)
      await h.search(a, "Date", {
        transactionDate: n === 13 ? today : "99-99-" + year,
      });
    else if (n === 17) await h.search(a, "Amount", { amount: "100" });
    else
      await h.search(a, "DateRange", {
        fromDate: n === 14 ? yesterday : today,
        toDate: n === 15 ? yesterday : today,
      });
    if ([12, 15, 18].includes(n)) {
      await expect(h.panel).toContainText(
        n === 18
          ? /invalid|format|required|valid date/i
          : /no transactions|not found|invalid|before|after|no results/i,
        { useInnerText: true },
      );
      return expect(h.rows).toHaveCount(0);
    }
    await expect(h.rows.locator('a[href*="id=' + id + '"]')).toBeVisible();
    if (n === 11) await expect(h.rows).toHaveCount(1);
    for (const r of await h.rows.all()) {
      const cells = await r.locator("td").allInnerTexts();
      if (n === 17) expect(cents(cells[2].trim() || cells[3])).toBe(10000);
      if ([13, 14, 16].includes(n))
        expect(n === 14 ? [today, yesterday] : [today]).toContain(
          cells[0].replaceAll("/", "-"),
        );
    }
  });
