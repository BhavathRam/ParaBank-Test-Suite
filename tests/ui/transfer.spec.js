const { test, expect, caseInfo } = require("../../utils/test");
const { cents, dollars } = require("../../utils/helpers");

// Messages the demo shows for rejected amounts. One shared pattern until the
// exact wording is confirmed against the live application.
const REJECTION_MESSAGE =
  /invalid|required|enter a|insufficient|greater|positive|cannot|must be|not enough/i;

// Known product defects (see docs/DefectReport.xlsx and docs/DefectReport-Addendum.md).
// These cases keep their original expectations and are declared with test.fail(),
// so they stay visible as failures-in-waiting and report an unexpected pass once fixed.
const KNOWN_DEFECTS = {
  TC_FT_002:
    "D22: empty amount shows an internal error page, not a validation message",
  TC_FT_003: "D23: zero amount is accepted with Transfer Complete",
  TC_FT_004:
    "D03: negative amount is accepted and moves money in the opposite direction",
  TC_FT_005: "D22: non-numeric amount shows an internal error page",
  TC_FT_006: "D22: special-character amount shows an internal error page",
  TC_FT_007:
    "D16: transfer above balance is accepted (overdraft; confirm policy)",
  TC_FT_010:
    "D25: 0.001 is accepted as $0.00 and the overview page then fails to load",
  TC_FT_011:
    "D16: transfer one cent above balance is accepted (overdraft; confirm policy)",
  TC_FT_014:
    "D24: 999999999999 is accepted and drives the source account hugely negative",
  TC_FT_016:
    "D21: double-clicking Transfer submits it twice and moves double the amount",
};

// Each case gets its title and tags from the catalog (utils/testData.js).
const caseTest = (id, body) => {
  const { title, tag } = caseInfo(id);
  const defect = KNOWN_DEFECTS[id];
  if (defect)
    test.fail(
      title,
      { tag, annotation: { type: "defect", description: defect } },
      body,
    );
  else test(title, { tag }, body);
};

// Shared assertions for a transfer that the demo must reject.
async function expectRejected({ transfer, overview, before }) {
  await expect(transfer.panel).toContainText(REJECTION_MESSAGE, {
    timeout: 4000,
    useInnerText: true,
  });
  expect(await overview.read()).toEqual(before);
}

// Shared assertions for a transfer that must succeed.
async function expectTransferred({ transfer, overview, before, a, b, amount }) {
  await transfer.success();
  expect(await overview.read()).toEqual({
    [a]: before[a] - cents(amount),
    [b]: before[b] + cents(amount),
  });
}

// Checks that account history shows the $100.00 transfer as a debit on A (column 3)
// or a credit on B (column 4).
async function expectHistoryRow({ history, id, isSource }) {
  await history.open(id);
  const column = isSource ? 3 : 4;
  await expect(
    history.rows
      .filter({ hasText: /funds transfer/i })
      .filter({ hasText: "$100.00" })
      .locator("td:nth-child(" + column + ")")
      .first(),
  ).toHaveText("$100.00");
}

caseTest("TC_FT_001", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "100");
  await transfer.success();
  for (const value of [String(a), String(b), "100.00"])
    await expect.soft(transfer.panel).toContainText(value);
  expect(await overview.read()).toEqual({
    [a]: before[a] - 10000,
    [b]: before[b] + 10000,
  });
});

caseTest("TC_FT_002", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_003", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "0");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_004", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "-100");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_005", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "ABC");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_006", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "@#$");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_007", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, dollars(before[a] + 100));
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_008", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  const amount = dollars(before[a]);
  await transfer.send(a, b, amount);
  await expectTransferred({ transfer, overview, before, a, b, amount });
});

caseTest("TC_FT_009", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "0.01");
  await expectTransferred({ transfer, overview, before, a, b, amount: "0.01" });
});

caseTest("TC_FT_010", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "0.001");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_011", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, dollars(before[a] + 1));
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_012", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, before } = await setup(true);
  await transfer.send(a, a, "100");
  await expect(transfer.panel).toContainText(/complete|error|same|invalid/i, {
    timeout: 4000,
    useInnerText: true,
  });
  expect(await overview.read()).toEqual(before);
});

caseTest("TC_FT_013", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "100.50");
  await expectTransferred({
    transfer,
    overview,
    before,
    a,
    b,
    amount: "100.50",
  });
});

caseTest("TC_FT_014", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "999999999999");
  await expectRejected({ transfer, overview, before });
});

caseTest("TC_FT_015", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "100");
  await expectTransferred({ transfer, overview, before, a, b, amount: "100" });
});

caseTest("TC_FT_016", async ({ bank }) => {
  const { setup, transfer, overview, history } = bank;
  const { a, b, before } = await setup(true);
  const counts = {};
  for (const id of [a, b]) {
    await history.open(id);
    counts[id] = await history.rows.count();
  }
  await transfer.send(a, b, "100", true);
  await expectTransferred({ transfer, overview, before, a, b, amount: "100" });
  for (const id of [a, b]) {
    await history.open(id);
    await expect(history.rows).toHaveCount(counts[id] + 1);
  }
});

caseTest("TC_FT_017", async ({ bank }) => {
  const { setup, transfer, overview, page } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "100");
  await transfer.success();
  await page.reload();
  expect(await overview.read()).toEqual({
    [a]: before[a] - 10000,
    [b]: before[b] + 10000,
  });
});

caseTest("TC_FT_018", async ({ bank }) => {
  const { setup, transfer, overview, history } = bank;
  const { a, b, before } = await setup(true);
  await transfer.send(a, b, "100");
  await expectTransferred({ transfer, overview, before, a, b, amount: "100" });
  await expectHistoryRow({ history, id: a, isSource: true });
  await expectHistoryRow({ history, id: b, isSource: false });
});
