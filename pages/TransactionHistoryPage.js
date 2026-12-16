const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { cents } = require("../utils/helpers");

class TransactionHistoryPage extends HomePage {
  get rows() {
    return this.panel
      .locator("tbody tr")
      .filter({ has: this.page.locator('a[href*="transaction"]') });
  }
  /** Rows whose text contains `text` (string or RegExp). */
  rowsMatching(text) {
    return this.rows.filter({ hasText: text });
  }
  /** The row that links to transaction `id`. */
  rowById(id) {
    return this.rows.locator('a[href*="id=' + id + '"]');
  }
  /** Parse a row into its date, description, debit, credit and transaction id. */
  async entry(row) {
    const [date, description, debit, credit] = await row
      .locator("td")
      .allInnerTexts();
    const href = await row.locator("a").getAttribute("href");
    return {
      date,
      description,
      debit: debit.trim(),
      credit: credit.trim(),
      id: href.match(/id=(\d+)/i)[1],
    };
  }
  /** Parse every visible row. */
  async entries() {
    const parsed = [];
    for (const row of await this.rows.all()) parsed.push(await this.entry(row));
    return parsed;
  }
  /** Cells of one column across all rows (3 debit, 4 credit). */
  cellsInColumn(column) {
    return this.rows.locator("td:nth-child(" + column + ")");
  }
  /** Assert the cells in `column` (3 debit, 4 credit) of rows containing `text`. */
  async expectAmountInColumn(text, column, amounts) {
    await expect(
      this.rowsMatching(text).locator("td:nth-child(" + column + ")"),
    ).toHaveText(amounts);
  }
  async open(id) {
    this.log("Open account activity");
    await this.page.goto("activity.htm?id=" + id);
    await expect(this.page.locator("#accountId")).toHaveText(id);
    await this.ready();
  }
  async ready() {
    await expect(
      this.rows
        .first()
        .or(this.panel.getByText(/no transactions/i).filter({ visible: true }))
        .first(),
    ).toBeVisible();
  }
  /** Account detail panel on the activity page. */
  async accountDetails() {
    return {
      type: await this.page.locator("#accountType").innerText(),
      balance: cents(await this.page.locator("#balance").innerText()),
      available: cents(
        await this.page.locator("#availableBalance").innerText(),
      ),
    };
  }
  /** Open the detail page of the transaction in `row`. */
  async openTransaction(row) {
    await row.locator("a").click();
  }
  async filter(selector, value) {
    await this.choose(selector, value);
    const response = this.page.waitForResponse((r) =>
      r.url().includes("transactions"),
    );
    await this.panel.locator("input[type=submit],input[type=button]").click();
    await response;
    await this.ready();
  }
  async search(account, mode, fields) {
    this.log("Find transactions by " + mode);
    await this.go("findtrans");
    await this.choose("#accountId", account);
    for (const [key, value] of Object.entries(fields))
      await this.page.locator("#" + key).fill(value);
    await this.page.locator("#findBy" + mode).click();
  }
}

module.exports = TransactionHistoryPage;
