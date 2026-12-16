const { test, expect } = require("../../utils/test");
const { BankApi } = require("../../utils/apiClient");
for (const c of require("../../utils/testData").cases.filter(
  (c) => c.type === "Integration" && c.id.startsWith("TC_INT_"),
)) {
  const n = Number(c.id.slice(-3));
  test(
    c.id + " " + c.title,
    {
      tag: [
        "@integration",
        "@regression",
        "@module_" + c.module,
        ...(c.smoke ? ["@smoke"] : []),
      ],
    },
    async ({ bank }, info) => {
      const {
        setup,
        page,
        accounts,
        overview,
        history,
        bills,
        transfer,
        login,
      } = bank;
      const { a, b, before } = await setup([4, 5, 7, 8, 10].includes(n));
      const api = new BankApi(page.request, info);
      api.a = Number(a);
      api.b = Number(b);
      const source = await api.json(await api.call("accounts/" + a));
      expect(source.id).toBe(api.a);
      api.customerId = source.customerId;
      if (n === 1) {
        const profile = await api.json(
          await api.call("customers/" + api.customerId),
        );
        const customer = bank.registration.customer;
        expect(profile.firstName).toBe(customer.firstName);
        expect(profile.lastName).toBe(customer.lastName);
      }
      if (n === 2 || n === 3) {
        const type = n === 2 ? "CHECKING" : "SAVINGS";
        const id = await accounts.open(a, type);
        expect((await api.account(id)).type).toBe(type);
      }
      if (n === 4) {
        await transfer.send(a, b, "12.34");
        await transfer.success();
        expect(await api.balances()).toEqual({
          [a]: before[a] - 1234,
          [b]: before[b] + 1234,
        });
      }
      if (n === 5) {
        await api.send("5.67");
        expect(await overview.read()).toEqual({
          [a]: before[a] - 567,
          [b]: before[b] + 567,
        });
      }
      if (n === 6) {
        await bills.pay(a, "8.91");
        await bills.success();
        expect(
          (await api.history()).filter(
            (r) =>
              r.type === "Debit" &&
              r.description.includes("Electricity Services") &&
              r.amount === 8.91,
          ),
        ).toHaveLength(1);
      }
      if (n === 7) expect(await api.balances()).toEqual(before);
      if (n === 8) {
        await transfer.send(a, b, "6.54");
        await transfer.success();
        await history.open(a);
        const ids = await history.rows
          .locator("a")
          .evaluateAll((links) =>
            links.map((l) => Number(new URL(l.href).searchParams.get("id"))),
          );
        const rows = await api.history();
        expect(rows.some((r) => r.amount === 6.54)).toBe(true);
        expect(ids.sort()).toEqual(rows.map((r) => r.id).sort());
      }
      if (n === 9) {
        const prior = await api.history();
        await bills.pay(a, "10", { verify: "111" });
        await expect(
          bills.panel.locator(".error:visible").first(),
        ).toContainText(/match/i);
        expect(await api.balances()).toEqual(before);
        expect(await api.history()).toEqual(prior);
      }
      if (n === 10) {
        await transfer.send(a, b, "10");
        await transfer.success();
        await api.json(await api.bill("5"));
        const expected = { [a]: before[a] - 1500, [b]: before[b] + 1000 };
        expect(await api.balances()).toEqual(expected);
        expect(await overview.read()).toEqual(expected);
        await login.logout();
      }
    },
  );
}
