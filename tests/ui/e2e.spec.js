const { defineCases, expect } = require("../../utils/test");

// D26: the bill payment is confirmed but the debit never posts (see DefectReport-Addendum.md).
const caseTest = defineCases({
  TC_E2E_001:
    "D26: Bill Payment Complete is shown but the account is not debited",
});

caseTest("TC_E2E_001", async ({ bank }) => {
  const { registration, login, accounts, overview, transfer, bills, history } =
    bank;
  await registration.create();
  await login.logout();
  await login.login(registration.username, registration.password);
  await login.expectLoggedIn();

  const initial = await overview.read();
  const a = Object.keys(initial)[0];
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

  await history.open(a);
  await history.expectAmountInColumn("Electricity Services", 3, ["$50.00"]);
  const transferRow = history
    .rowsMatching(/funds transfer/i)
    .filter({ hasText: "$100.00" })
    .first();
  const { id } = await history.entry(transferRow);
  await history.search(a, "Id", { transactionId: id });
  await expect(history.rowById(id)).toBeVisible();
  await login.logout();
});
