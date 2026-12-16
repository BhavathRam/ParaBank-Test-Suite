const { defineCases, expect } = require("../../utils/test");
const { dollars } = require("../../utils/helpers");

// Known product defects (see docs/DefectReport.xlsx). Cases not yet confirmed
// against the live demo are not listed.
const KNOWN_DEFECTS = {
  TC_ACC_005:
    "D27: account opened with a balance below the minimum; the source goes negative",
  TC_ACC_007:
    "D27: account opened with a balance below the minimum; the source goes negative",
  TC_ACC_012: "D28: double-clicking Open New Account creates two accounts",
};
const caseTest = defineCases(KNOWN_DEFECTS);

// Opens an account of `type` from a fresh customer and checks the balances.
async function expectOpened(bank, type, { double = false } = {}) {
  const { setup, accounts, overview } = bank;
  const { a, before } = await setup();
  const minimum = await accounts.form(a);
  const id = await accounts.open(a, type, double);
  expect(await overview.read()).toEqual({
    ...before,
    [a]: before[a] - minimum,
    [id]: minimum,
  });
  return { a, id, minimum, before };
}

// Moves money so the source holds exactly `target(minimum)` cents, then returns
// the context needed to attempt opening an account.
async function withSourceBalance(bank, target) {
  const { setup, accounts, overview, transfer } = bank;
  const { a, b, before } = await setup(true);
  const minimum = await accounts.form(a);
  await transfer.send(a, b, dollars(before[a] - target(minimum)));
  await transfer.success();
  const current = await overview.read();
  expect(current[a]).toBe(target(minimum));
  return { a, minimum, current };
}

// Opening an account below the minimum balance must be refused and change nothing.
async function expectRefused(bank, target) {
  const { accounts, overview } = bank;
  const { a, current } = await withSourceBalance(bank, target);
  await accounts.open(a, "SAVINGS", false, true);
  expect(await overview.read()).toEqual(current);
}

// Opening an account at or above the minimum balance must succeed.
async function expectOpenedAfterTransfer(bank, target) {
  const { accounts, overview } = bank;
  const { a, minimum, current } = await withSourceBalance(bank, target);
  const id = await accounts.open(a, "SAVINGS");
  expect(await overview.read()).toEqual({
    ...current,
    [a]: current[a] - minimum,
    [id]: minimum,
  });
}

// The confirmation link only exists until the page changes, so check the type first.
for (const type of ["CHECKING", "SAVINGS"]) {
  caseTest(
    type === "CHECKING" ? "TC_ACC_001" : "TC_ACC_002",
    async ({ bank }) => {
      const { setup, accounts, overview } = bank;
      const { a, before } = await setup();
      const minimum = await accounts.form(a);
      const id = await accounts.open(a, type);
      await accounts.expectNewAccountType(type);
      expect(await overview.read()).toEqual({
        ...before,
        [a]: before[a] - minimum,
        [id]: minimum,
      });
    },
  );
}

caseTest("TC_ACC_003", async ({ bank }) => {
  const { setup, accounts } = bank;
  const { a } = await setup();
  await accounts.form(a);
  await accounts.expectAccountTypes(["CHECKING", "SAVINGS"]);
});

caseTest("TC_ACC_004", async ({ bank }) => {
  const { setup, accounts } = bank;
  const { a, b } = await setup(true);
  await accounts.form(a);
  await accounts.expectFundingAccounts([a, b]);
});

caseTest("TC_ACC_005", ({ bank }) => expectRefused(bank, () => 0));
caseTest("TC_ACC_006", ({ bank }) =>
  expectOpenedAfterTransfer(bank, (minimum) => minimum),
);
caseTest("TC_ACC_007", ({ bank }) =>
  expectRefused(bank, (minimum) => minimum - 1),
);
caseTest("TC_ACC_008", ({ bank }) =>
  expectOpenedAfterTransfer(bank, (minimum) => minimum + 1),
);

caseTest("TC_ACC_009", ({ bank }) => expectOpened(bank, "SAVINGS"));

caseTest("TC_ACC_010", async ({ bank }) => {
  const { accounts, overview } = bank;
  const { a, id, minimum, before } = await expectOpened(bank, "SAVINGS");
  const other = await accounts.open(a, "CHECKING");
  expect(other).not.toBe(id);
  expect(await overview.read()).toEqual({
    ...before,
    [a]: before[a] - 2 * minimum,
    [id]: minimum,
    [other]: minimum,
  });
});

caseTest("TC_ACC_011", async ({ bank }) => {
  const { accounts, overview } = bank;
  const { a, id, minimum, before } = await expectOpened(bank, "SAVINGS");
  const other = await accounts.open(a, "CHECKING");
  expect(other).not.toBe(id);
  expect(await overview.read()).toEqual({
    ...before,
    [a]: before[a] - 2 * minimum,
    [id]: minimum,
    [other]: minimum,
  });
});

caseTest("TC_ACC_012", ({ bank }) =>
  expectOpened(bank, "SAVINGS", { double: true }),
);
