const { test, expect } = require("../../utils/test");
const { BankApi } = require("../../utils/apiClient");
const { cases } = require("../../utils/testData");

// Known product defects (see docs/DefectReport-Addendum.md). These two cases
// depend on a bill payment, which the demo confirms but does not post.
const D26 =
  "D26: Bill Payment Complete is shown but the account is not debited";
const KNOWN_DEFECTS = { TC_INT_006: D26, TC_INT_010: D26 };

// One test per catalog case. Tags match the earlier suite: @integration, the
// catalog module, and @smoke when the catalog says so.
function intCase(id, body) {
  const c = cases.find((x) => x.id === id);
  const tag = [
    "@integration",
    "@regression",
    "@module_" + c.module,
    ...(c.smoke ? ["@smoke"] : []),
  ];
  const title = id + " " + c.title;
  const defect = KNOWN_DEFECTS[id];
  if (defect)
    test.fail(
      title,
      { tag, annotation: { type: "defect", description: defect } },
      body,
    );
  else test(title, { tag }, body);
}

// Registers a customer through the UI, then links an API client to the same
// checking account so the test can compare both views.
async function startWith(bank, info, { twoAccounts = false } = {}) {
  const { a, b, before } = await bank.setup(twoAccounts);
  const api = new BankApi(bank.page.request, info);
  api.a = Number(a);
  api.b = Number(b);
  const source = await api.json(await api.call("accounts/" + a));
  expect(source.id).toBe(api.a);
  api.customerId = source.customerId;
  return { a, b, before, api };
}

intCase("TC_INT_001", async ({ bank }, info) => {
  const { api } = await startWith(bank, info);
  const profile = await api.json(await api.call("customers/" + api.customerId));
  const customer = bank.registration.customer;
  expect(profile.firstName).toBe(customer.firstName);
  expect(profile.lastName).toBe(customer.lastName);
});

for (const [id, type] of [
  ["TC_INT_002", "CHECKING"],
  ["TC_INT_003", "SAVINGS"],
]) {
  intCase(id, async ({ bank }, info) => {
    const { a, api } = await startWith(bank, info);
    const newId = await bank.accounts.open(a, type);
    expect((await api.account(newId)).type).toBe(type);
  });
}

intCase("TC_INT_004", async ({ bank }, info) => {
  const { a, b, before, api } = await startWith(bank, info, {
    twoAccounts: true,
  });
  await bank.transfer.send(a, b, "12.34");
  await bank.transfer.success();
  expect(await api.balances()).toEqual({
    [a]: before[a] - 1234,
    [b]: before[b] + 1234,
  });
});

intCase("TC_INT_005", async ({ bank }, info) => {
  const { a, b, before, api } = await startWith(bank, info, {
    twoAccounts: true,
  });
  await api.send("5.67");
  expect(await bank.overview.read()).toEqual({
    [a]: before[a] - 567,
    [b]: before[b] + 567,
  });
});

intCase("TC_INT_006", async ({ bank }, info) => {
  const { a, api } = await startWith(bank, info);
  await bank.bills.pay(a, "8.91");
  await bank.bills.success();
  const debits = (await api.history()).filter(
    (r) =>
      r.type === "Debit" &&
      r.description.includes("Electricity Services") &&
      r.amount === 8.91,
  );
  expect(debits).toHaveLength(1);
});

intCase("TC_INT_007", async ({ bank }, info) => {
  const { before, api } = await startWith(bank, info, { twoAccounts: true });
  expect(await api.balances()).toEqual(before);
});

intCase("TC_INT_008", async ({ bank }, info) => {
  const { a, b, api } = await startWith(bank, info, { twoAccounts: true });
  await bank.transfer.send(a, b, "6.54");
  await bank.transfer.success();
  await bank.history.open(a);
  const rows = await api.history();
  expect(rows.some((r) => r.amount === 6.54)).toBe(true);
  // The activity table is filled in by Ajax, so wait for every row.
  await expect(bank.history.rows).toHaveCount(rows.length);
  const uiIds = (await bank.history.entries()).map((e) => Number(e.id));
  expect(uiIds.sort()).toEqual(rows.map((r) => r.id).sort());
});

intCase("TC_INT_009", async ({ bank }, info) => {
  const { a, before, api } = await startWith(bank, info);
  const prior = await api.history();
  await bank.bills.pay(a, "10", { verify: "111" });
  await bank.bills.expectError(/match/i);
  expect(await api.balances()).toEqual(before);
  expect(await api.history()).toEqual(prior);
});

intCase("TC_INT_010", async ({ bank }, info) => {
  const { a, b, before, api } = await startWith(bank, info, {
    twoAccounts: true,
  });
  await bank.transfer.send(a, b, "10");
  await bank.transfer.success();
  await api.json(await api.bill("5"));
  const expected = { [a]: before[a] - 1500, [b]: before[b] + 1000 };
  expect(await api.balances()).toEqual(expected);
  expect(await bank.overview.read()).toEqual(expected);
  await bank.login.logout();
});
