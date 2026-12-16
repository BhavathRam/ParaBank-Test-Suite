const { scenario, expect } = require("../../utils/test");
scenario(
  "E2E",
  1,
  async ({
    registration,
    login,
    accounts,
    overview,
    transfer,
    bills,
    history: h,
  }) => {
    await registration.create();
    await login.logout();
    await login.login(registration.username, registration.password);
    await expect(login.panel).toContainText("Accounts Overview");
    const initial = await overview.read(),
      a = Object.keys(initial)[0];
    const b = await accounts.open(a);
    const start = await overview.read();
    expect(start).toEqual({
      [a]: initial[a] - accounts.minimum,
      [b]: accounts.minimum,
    });
    await transfer.send(a, b, "100");
    await transfer.success();
    expect(await overview.read()).toEqual({
      [a]: start[a] - 10000,
      [b]: start[b] + 10000,
    });
    await bills.pay(a, "50");
    await bills.success();
    expect(await overview.read()).toEqual({
      [a]: start[a] - 15000,
      [b]: start[b] + 10000,
    });
    await h.open(a);
    await expect(
      h.rows.filter({ hasText: "Electricity Services" }),
    ).toContainText("$50.00");
    const link = h.rows
      .filter({ hasText: /funds transfer/i })
      .filter({ hasText: "$100.00" })
      .locator("a")
      .first();
    const id = (await link.getAttribute("href")).split("id=")[1];
    await h.search(a, "Id", { transactionId: id });
    await expect(h.rows.locator('a[href*="id=' + id + '"]')).toBeVisible();
    await login.logout();
  },
);
