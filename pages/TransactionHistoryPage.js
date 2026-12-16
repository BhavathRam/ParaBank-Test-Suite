const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");

class TransactionHistoryPage extends HomePage {
  get rows() {
    return this.panel
      .locator("tbody tr")
      .filter({ has: this.page.locator('a[href*="transaction"]') });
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
