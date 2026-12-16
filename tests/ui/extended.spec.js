const { defineCases, expect } = require("../../utils/test");

// Known product defects (see docs/DefectReport.xlsx).
const D26 =
  "D26: Bill Payment Complete is shown but the account is not debited";
const KNOWN_DEFECTS = {
  TC_EXT_006: D26,
  TC_EXT_007: D26,
  TC_EXT_009: D26,
  TC_EXT_002:
    "D03: a negative transfer is accepted and posts entries to both accounts",
};
const caseTest = defineCases(KNOWN_DEFECTS);

// Registers a customer with two accounts and returns shortcuts for common steps.
async function start(bank) {
  const { transfer, bills, history, overview } = bank;
  const { a, b, before } = await bank.setup(true);
  return {
    a,
    b,
    before,
    send: async (value, to = b) => {
      await transfer.send(a, to, value);
      await transfer.success();
    },
    pay: async (value, from = a) => {
      await bills.pay(from, value);
      await bills.success();
    },
    entries: async (id) => {
      await history.open(id);
      return history.rows.allInnerTexts();
    },
    balances: () => overview.read(),
  };
}

caseTest("TC_EXT_001", async ({ bank }) => {
  const { a, b, before, send, balances } = await start(bank);
  await send("12.34");
  const after = await balances();
  expect(after[a] + after[b]).toBe(before[a] + before[b]);
  expect(after[b]).toBe(before[b] + 1234);
});

caseTest("TC_EXT_002", async ({ bank }) => {
  const { transfer } = bank;
  const { a, b, entries } = await start(bank);
  const old = [await entries(a), await entries(b)];
  await transfer.send(a, b, "-1");
  await transfer.expectPanelText(/error|invalid|complete|positive/i);
  expect([await entries(a), await entries(b)]).toEqual(old);
});

caseTest("TC_EXT_003", async ({ bank }) => {
  const { bills } = bank;
  const { a, before, balances } = await start(bank);
  await bills.pay(a, "10", { verify: "111" });
  await bills.expectPanelText(/match/i);
  expect(await balances()).toEqual(before);
});

caseTest("TC_EXT_004", async ({ bank }) => {
  const { login, registration } = bank;
  const { a, b, before, send, balances } = await start(bank);
  await send("10");
  await login.logout();
  await login.login(registration.username, registration.password);
  await login.expectLoggedIn();
  expect(await balances()).toEqual({
    [a]: before[a] - 1000,
    [b]: before[b] + 1000,
  });
});

caseTest("TC_EXT_005", async ({ bank }) => {
  const { a, b, before, send, balances } = await start(bank);
  await send("0.10");
  await send("0.20");
  expect(await balances()).toEqual({
    [a]: before[a] - 30,
    [b]: before[b] + 30,
  });
});

caseTest("TC_EXT_006", async ({ bank }) => {
  const { b, before, pay, balances } = await start(bank);
  await pay("1", b);
  expect(await balances()).toEqual({ ...before, [b]: before[b] - 100 });
});

caseTest("TC_EXT_007", async ({ bank }) => {
  const { history } = bank;
  const { a, pay } = await start(bank);
  await pay("12.34");
  await history.open(a);
  await history.openTransaction(history.rowsMatching("Electricity Services"));
  await expect(history.panel).toContainText("Electricity Services");
  await expect(history.panel).toContainText("$12.34");
});

caseTest("TC_EXT_008", async ({ bank }) => {
  const { a, b, before, send, balances } = await start(bank);
  await send(" 1.00 ");
  expect(await balances()).toEqual({
    [a]: before[a] - 100,
    [b]: before[b] + 100,
  });
});

caseTest("TC_EXT_009", async ({ bank }) => {
  const { history } = bank;
  const { a, send, pay } = await start(bank);
  await send("2");
  await pay("3");
  await history.open(a);
  for (const amount of ["$2.00", "$3.00"])
    await expect(
      history.cellsInColumn(3).filter({ hasText: amount }),
    ).toHaveCount(1);
});

caseTest("TC_EXT_010", async ({ bank }) => {
  const { accounts, overview } = bank;
  const { a, send } = await start(bank);
  const c = await accounts.open(a);
  const before = await overview.read();
  await send("1", c);
  expect(await overview.read()).toEqual({
    ...before,
    [a]: before[a] - 100,
    [c]: before[c] + 100,
  });
});
