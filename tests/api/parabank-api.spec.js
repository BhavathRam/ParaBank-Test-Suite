const { apiCase, expect } = require("../../utils/apiClient");
const { cents } = require("../../utils/helpers");

apiCase("TC_API_001", async (api) => {
  const source = await api.account();
  expect(source.type).toBe("CHECKING");
  expect(cents(String(source.balance))).toBe(api.start);
});
apiCase("TC_API_002", async (api) => {
  const id = await api.open();
  expect((await api.account(id)).type).toBe("SAVINGS");
});
apiCase("TC_API_003", async (api) => {
  const id = await api.open();
  const balances = await api.balances();
  expect(balances[id]).toBeGreaterThan(0);
  expect(balances[api.a] + balances[id]).toBe(api.start);
});
apiCase("TC_API_004", async (api) => {
  const b = await api.open();
  const before = await api.balances();
  await api.send("10.00");
  expect(await api.balances()).toEqual({
    [api.a]: before[api.a] - 1000,
    [b]: before[b] + 1000,
  });
});
apiCase("TC_API_005", async (api) => {
  const b = await api.open();
  await api.send("3.21");
  for (const [id, type] of [
    [api.a, "Debit"],
    [b, "Credit"],
  ]) {
    const ledger = await api.history(id);
    expect(
      ledger.filter((r) => r.type === type && r.amount === 3.21),
    ).toHaveLength(1);
  }
});
apiCase(
  "TC_API_006",
  async (api) => {
    await api.open();
    await api.reject(() => api.transfer("-1"));
  },
  "D03: REST transfer accepts a negative amount",
);
apiCase("TC_API_007", async (api) => {
  const receipt = await api.json(await api.bill("5.25"));
  expect(receipt).toMatchObject({
    accountId: api.a,
    payeeName: "Electricity Services",
    amount: 5.25,
  });
  expect((await api.balances())[api.a]).toBe(api.start - 525);
});
apiCase(
  "TC_API_008",
  async (api) => {
    await api.reject(() => api.bill("-2"));
  },
  "D04: REST bill payment accepts a negative amount",
);
apiCase("TC_API_009", async (api) => {
  await api.open();
  await api.send("4.56");
  const rows = await api.history();
  const debit = rows.find((r) => r.amount === 4.56 && r.type === "Debit");
  expect(debit).toBeDefined();
  expect(debit.description).toMatch(/transfer/i);
  expect(debit.date).toBeGreaterThan(0);
});
apiCase("TC_API_010", async (api) => {
  // Guarantee at least one match rather than relying on shared demo records.
  await api.open();
  await api.send("100.00");
  await api.loginAgain();
  const [first] = await api.list();
  expect(first).toBeDefined();
  const rows = await api.history(first.id, "/amount/100.00");
  expect(rows.length, "Expected at least one matching posting").toBeGreaterThan(
    0,
  );
  for (const row of rows) {
    expect(row.amount).toBe(100);
    expect(row.accountId).toBe(first.id);
  }
});
