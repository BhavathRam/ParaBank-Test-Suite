const { scenario, expect } = require("../../utils/test");
for (let n = 1; n <= 10; n++)
  scenario(
    "EXT",
    n,
    async ({
      setup,
      registration,
      login,
      transfer: t,
      bills,
      history: h,
      accounts,
      overview: o,
    }) => {
      let { a, b, before } = await setup(true);
      const send = async (value, to = b) => {
        await t.send(a, to, value);
        await t.success();
      };
      const pay = async (value, from = a) => {
        await bills.pay(from, value);
        await bills.success();
      };
      const entries = async (id) => {
        await h.open(id);
        return h.rows.allInnerTexts();
      };
      if (n === 1) {
        await send("12.34");
        const after = await o.read();
        expect(after[a] + after[b]).toBe(before[a] + before[b]);
        expect(after[b]).toBe(before[b] + 1234);
      }
      if (n === 2) {
        const old = [await entries(a), await entries(b)];
        await t.send(a, b, "-1");
        await expect(t.panel).toContainText(
          /error|invalid|complete|positive/i,
          { useInnerText: true },
        );
        expect([await entries(a), await entries(b)]).toEqual(old);
      }
      if (n === 3) {
        await bills.pay(a, "10", { verify: "111" });
        await expect(bills.panel).toContainText(/match/i, {
          useInnerText: true,
        });
        expect(await o.read()).toEqual(before);
      }
      if (n === 4) {
        await send("10");
        await login.logout();
        await login.login(registration.username, registration.password);
        await expect(login.panel).toContainText("Accounts Overview");
        expect(await o.read()).toEqual({
          [a]: before[a] - 1000,
          [b]: before[b] + 1000,
        });
      }
      if (n === 5) {
        await send("0.10");
        await send("0.20");
        expect(await o.read()).toEqual({
          [a]: before[a] - 30,
          [b]: before[b] + 30,
        });
      }
      if (n === 6) {
        await pay("1", b);
        expect(await o.read()).toEqual({ ...before, [b]: before[b] - 100 });
      }
      if (n === 7) {
        await pay("12.34");
        await h.open(a);
        await h.rows
          .filter({ hasText: "Electricity Services" })
          .locator("a")
          .click();
        await expect(h.panel).toContainText("Electricity Services");
        await expect(h.panel).toContainText("$12.34");
      }
      if (n === 8) {
        await send(" 1.00 ");
        expect(await o.read()).toEqual({
          [a]: before[a] - 100,
          [b]: before[b] + 100,
        });
      }
      if (n === 9) {
        await send("2");
        await pay("3");
        await h.open(a);
        for (const amount of ["$2.00", "$3.00"])
          await expect(
            h.rows.locator("td:nth-child(3)").filter({ hasText: amount }),
          ).toHaveCount(1);
      }
      if (n === 10) {
        const c = await accounts.open(a);
        before = await o.read();
        await send("1", c);
        expect(await o.read()).toEqual({
          ...before,
          [a]: before[a] - 100,
          [c]: before[c] + 100,
        });
      }
    },
  );
