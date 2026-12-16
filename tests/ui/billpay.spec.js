const { defineCases, expect } = require("../../utils/test");
const { cents, dollars } = require("../../utils/helpers");
const { payee } = require("../../utils/testData");

// Known product defects (see docs/DefectReport.xlsx and docs/DefectReport-Addendum.md).
const D26 =
  "D26: Bill Payment Complete is shown but the account is not debited";
const KNOWN_DEFECTS = {
  TC_BP_001: D26,
  TC_BP_005: "D20: invalid payee phone number is accepted",
  TC_BP_009: "D04: zero amount payment is accepted",
  TC_BP_010: "D04: negative amount payment is accepted",
  TC_BP_012: "D17: payment above the balance is accepted (confirm policy)",
  TC_BP_013: D26,
  TC_BP_014: D26,
  TC_BP_015: D26,
  TC_BP_016: D26,
  TC_BP_017: D26,
  TC_BP_018: D26,
};
const caseTest = defineCases(KNOWN_DEFECTS);

const BLANK_PAYEE = Object.fromEntries(Object.keys(payee).map((k) => [k, ""]));
const ANY_ERROR = /required|valid|amount|insufficient|error/i;

// Submits an invalid bill payment, checks the message, and checks nothing was debited.
// `amount` may be a function of the source balance in cents.
async function expectRejected(bank, { changes, amount = "50", message }) {
  const { setup, bills, overview } = bank;
  const { a, before } = await setup();
  const value = typeof amount === "function" ? amount(before[a]) : amount;
  await bills.pay(a, value, changes);
  await bills.expectError(message ?? ANY_ERROR);
  expect(await overview.read()).toEqual(before);
}

// Submits a valid bill payment and checks the debit on the overview.
async function expectPaid(bank, amount) {
  const { setup, bills, overview } = bank;
  const { a, before } = await setup();
  const value = typeof amount === "function" ? amount(before[a]) : amount;
  await bills.pay(a, value);
  await bills.success();
  expect(await overview.read()).toEqual({ [a]: before[a] - cents(value) });
}

caseTest("TC_BP_001", async ({ bank }) => {
  const { setup, bills, overview } = bank;
  const { a, before } = await setup();
  await bills.pay(a, "50");
  await bills.success();
  for (const value of [a, "Electricity Services", "50.00"])
    await expect(bills.panel).toContainText(value);
  expect(await overview.read()).toEqual({ [a]: before[a] - cents("50") });
});

caseTest("TC_BP_002", async ({ bank }) => {
  const { setup, bills, overview } = bank;
  const { a, before } = await setup();
  await bills.pay(a, "", BLANK_PAYEE);
  await bills.expectError(ANY_ERROR);
  expect(await bills.errors.count()).toBeGreaterThanOrEqual(8);
  expect(await overview.read()).toEqual(before);
});

caseTest("TC_BP_003", ({ bank }) =>
  expectRejected(bank, { changes: { name: "" }, message: /payee/i }),
);
caseTest("TC_BP_004", ({ bank }) =>
  expectRejected(bank, {
    changes: { "address.street": "" },
    message: /address/i,
  }),
);
caseTest("TC_BP_005", ({ bank }) =>
  expectRejected(bank, { changes: { phone: "ABC123" }, message: /phone/i }),
);
caseTest("TC_BP_006", ({ bank }) =>
  expectRejected(bank, { changes: { verify: "222222" }, message: /match/i }),
);
caseTest("TC_BP_007", ({ bank }) =>
  expectRejected(bank, {
    changes: { accountNumber: "abc" },
    message: /account|valid/i,
  }),
);
caseTest("TC_BP_008", ({ bank }) =>
  expectRejected(bank, { amount: "", message: /amount/i }),
);
caseTest("TC_BP_009", ({ bank }) => expectRejected(bank, { amount: "0" }));
caseTest("TC_BP_010", ({ bank }) => expectRejected(bank, { amount: "-50" }));
caseTest("TC_BP_011", ({ bank }) => expectRejected(bank, { amount: "ABC" }));
caseTest("TC_BP_012", ({ bank }) =>
  expectRejected(bank, { amount: (balance) => dollars(balance + 100) }),
);

caseTest("TC_BP_013", ({ bank }) =>
  expectPaid(bank, (balance) => dollars(balance)),
);
caseTest("TC_BP_014", ({ bank }) => expectPaid(bank, "0.01"));
caseTest("TC_BP_015", ({ bank }) => expectPaid(bank, "50.75"));
caseTest("TC_BP_016", ({ bank }) => expectPaid(bank, "50"));

caseTest("TC_BP_017", async ({ bank }) => {
  const { setup, bills, overview, history } = bank;
  const { a, before } = await setup();
  await bills.pay(a, "50", {}, true);
  await bills.success();
  expect(await overview.read()).toEqual({ [a]: before[a] - cents("50") });
  await history.open(a);
  await history.expectAmountInColumn("Electricity Services", 3, ["$50.00"]);
});

caseTest("TC_BP_018", async ({ bank }) => {
  const { setup, bills, overview, history } = bank;
  const { a, before } = await setup();
  await bills.pay(a, "50");
  await bills.success();
  expect(await overview.read()).toEqual({ [a]: before[a] - cents("50") });
  await history.open(a);
  await history.expectAmountInColumn("Electricity Services", 3, ["$50.00"]);
});
