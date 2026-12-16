const { defineCases, expect } = require("../../utils/test");

const caseTest = defineCases();

caseTest("TC_AO_001", async ({ bank }) => {
  const { setup, overview } = bank;
  const { a, b } = await setup(true);
  for (const id of [a, b]) {
    expect(id).toMatch(/^\d+$/);
    expect(overview.available[id]).toBeGreaterThanOrEqual(0);
  }
});

caseTest("TC_AO_002", async ({ bank }) => {
  const { before, b } = await bank.setup(true);
  expect(before[b]).toBeGreaterThan(0);
});

caseTest("TC_AO_003", async ({ bank }) => {
  const { before, a, b } = await bank.setup(true);
  expect(bank.overview.total).toBe(before[a] + before[b]);
});

caseTest("TC_AO_004", async ({ bank }) => {
  const { history, overview } = bank;
  const { before, b } = await bank.setup(true);
  await history.open(b);
  expect(await history.accountDetails()).toEqual({
    type: "SAVINGS",
    balance: before[b],
    available: overview.available[b],
  });
});

caseTest("TC_AO_019", async ({ bank }) => {
  const { before } = await bank.setup(true);
  expect(await bank.overview.read(true)).toEqual(before);
});

caseTest("TC_AO_020", ({ bank }) => bank.overview.expectRequiresLogin());
