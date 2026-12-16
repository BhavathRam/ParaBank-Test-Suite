const { defineCases, expect } = require("../../utils/test");
const { cents } = require("../../utils/helpers");

// Known product defects (see docs/DefectReport.xlsx). Cases not yet confirmed
// against the live demo are not listed.
const DATE_ROWS =
  "D29: date search returns a row dated NaN-NaN-NaN with no description";
const KNOWN_DEFECTS = {
  TC_AO_012:
    "D31: searching an unknown transaction ID shows an internal error page",
  TC_AO_010:
    "D34: the list and the detail page show different dates for one transaction (12-15 vs 12-16); confirm against server time zone",
  TC_AO_013: DATE_ROWS,
  TC_AO_014: DATE_ROWS,
  TC_AO_015:
    "D30: date range with the end before the start is accepted and returns results",
  TC_AO_016: DATE_ROWS,
  TC_AO_018: DATE_ROWS,
};
const caseTest = defineCases(KNOWN_DEFECTS);

const dateText = (date) =>
  [date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCFullYear()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
const monthName = (index) =>
  new Date(Date.UTC(2025, index, 1)).toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  });

// Makes a $100 transfer from A to B and opens the activity page of `account`
// ("a" or "b"). Returns the transfer row and the facts search cases need.
async function withTransfer(bank, account = "a") {
  const { setup, transfer, history } = bank;
  const { a, b } = await setup(true);
  await transfer.send(a, b, "100");
  await transfer.success();
  await history.open(account === "b" ? b : a);
  const row = history
    .rowsMatching(/funds transfer/i)
    .filter({ hasText: "$100.00" })
    .first();
  await expect(row).toBeVisible();
  const entry = await history.entry(row);
  const [month, day, year] = entry.date.split(/[-/]/).map(Number);
  const current = new Date(Date.UTC(year, month - 1, day));
  return {
    a,
    history,
    row,
    entry,
    month,
    year,
    today: dateText(current),
    yesterday: dateText(new Date(+current - 86400000)),
  };
}

// Every row left after a debit/credit filter must carry an amount only in that column.
async function expectOnlyColumn(history, creditColumn) {
  for (const entry of await history.entries()) {
    const [amount, other] = creditColumn
      ? [entry.credit, entry.debit]
      : [entry.debit, entry.credit];
    expect(cents(amount)).toBeGreaterThan(0);
    expect(other).toBe("");
  }
}

caseTest("TC_AO_005", async ({ bank }) => {
  const { entry, today } = await withTransfer(bank);
  expect(today).toMatch(/^\d\d-\d\d-\d{4}$/);
  expect(cents(entry.debit)).toBe(10000);
});

caseTest("TC_AO_006", async ({ bank }) => {
  const { history, row, month } = await withTransfer(bank);
  await history.filter("#month", { label: monthName(month - 1) });
  await expect(row).toBeVisible();
  for (const entry of await history.entries())
    expect(Number(entry.date.slice(0, 2))).toBe(month);
});

caseTest("TC_AO_007", async ({ bank }) => {
  const { history, row } = await withTransfer(bank, "b");
  await history.filter("#transactionType", { label: "Credit" });
  await expect(row).toBeVisible();
  await expectOnlyColumn(history, true);
});

caseTest("TC_AO_008", async ({ bank }) => {
  const { history, row } = await withTransfer(bank);
  await history.filter("#transactionType", { label: "Debit" });
  await expect(row).toBeVisible();
  await expectOnlyColumn(history, false);
});

caseTest("TC_AO_009", async ({ bank }) => {
  const { history, month } = await withTransfer(bank);
  await history.filter("#month", { label: monthName(month) });
  await expect(history.rows).toHaveCount(0);
});

caseTest("TC_AO_010", async ({ bank }) => {
  const { history, row, entry } = await withTransfer(bank);
  await history.openTransaction(row);
  for (const value of [
    entry.id,
    entry.date,
    entry.description,
    "Debit",
    "$100.00",
  ])
    await expect(history.panel).toContainText(value, { ignoreCase: true });
});

caseTest("TC_AO_011", async ({ bank }) => {
  const { history, a, entry } = await withTransfer(bank);
  await history.search(a, "Id", { transactionId: entry.id });
  await expect(history.rowById(entry.id)).toBeVisible();
  await expect(history.rows).toHaveCount(1);
});

caseTest("TC_AO_012", async ({ bank }) => {
  const { history, a } = await withTransfer(bank);
  await history.search(a, "Id", { transactionId: "999999999" });
  await history.expectPanelText(
    /no transactions|not found|invalid|before|after|no results/i,
  );
  await expect(history.rows).toHaveCount(0);
});

caseTest("TC_AO_013", async ({ bank }) => {
  const { history, a, entry, today } = await withTransfer(bank);
  await history.search(a, "Date", { transactionDate: today });
  await expect(history.rowById(entry.id)).toBeVisible();
  for (const found of await history.entries())
    expect(found.date.replaceAll("/", "-")).toBe(today);
});

caseTest("TC_AO_014", async ({ bank }) => {
  const { history, a, entry, today, yesterday } = await withTransfer(bank);
  await history.search(a, "DateRange", { fromDate: yesterday, toDate: today });
  await expect(history.rowById(entry.id)).toBeVisible();
  for (const found of await history.entries())
    expect([today, yesterday]).toContain(found.date.replaceAll("/", "-"));
});

caseTest("TC_AO_015", async ({ bank }) => {
  const { history, a, today, yesterday } = await withTransfer(bank);
  await history.search(a, "DateRange", { fromDate: today, toDate: yesterday });
  await history.expectPanelText(
    /no transactions|not found|invalid|before|after|no results/i,
  );
  await expect(history.rows).toHaveCount(0);
});

caseTest("TC_AO_016", async ({ bank }) => {
  const { history, a, entry, today } = await withTransfer(bank);
  await history.search(a, "DateRange", { fromDate: today, toDate: today });
  await expect(history.rowById(entry.id)).toBeVisible();
  for (const found of await history.entries())
    expect(found.date.replaceAll("/", "-")).toBe(today);
});

caseTest("TC_AO_017", async ({ bank }) => {
  const { history, a, entry } = await withTransfer(bank);
  await history.search(a, "Amount", { amount: "100" });
  await expect(history.rowById(entry.id)).toBeVisible();
  for (const found of await history.entries())
    expect(cents(found.debit || found.credit)).toBe(10000);
});

caseTest("TC_AO_018", async ({ bank }) => {
  const { history, a, year } = await withTransfer(bank);
  await history.search(a, "Date", { transactionDate: "99-99-" + year });
  await history.expectPanelText(/invalid|format|required|valid date/i);
  await expect(history.rows).toHaveCount(0);
});
