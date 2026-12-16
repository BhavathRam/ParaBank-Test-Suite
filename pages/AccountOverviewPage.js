const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { cents } = require("../utils/helpers");

class AccountOverviewPage extends HomePage {
  get accountRows() {
    return this.page.locator("#accountTable tbody tr");
  }
  get accountLinks() {
    return this.page.locator("#accountTable a");
  }
  /** Account balances in cents, keyed by account number. Also fills `total` and `available`. */
  async read(refresh = false) {
    if (refresh) await this.page.reload();
    else await this.go("overview");
    await expect(this.accountRows.first().locator("a")).toBeVisible();
    const list = await this.accountRows.evaluateAll((rs) =>
      rs.map((r) => [...r.cells].map((c) => c.innerText)),
    );
    this.total = cents(list.find((r) => /total/i.test(r[0]))[1]);
    this.available = {};
    const balances = {};
    for (const [id, amount, available] of list.filter((r) =>
      /^\d+$/.test(r[0]),
    )) {
      balances[id] = cents(amount);
      this.available[id] = cents(available);
    }
    this.log("Read " + Object.keys(balances).length + " account balances");
    return balances;
  }
  /** Visiting the overview while signed out must show the login form or an error. */
  async expectRequiresLogin() {
    await this.go("overview");
    await expect(this.page.locator("#loginPanel,.error").first()).toBeVisible();
    await expect(this.accountLinks).toHaveCount(0);
  }
}
module.exports = AccountOverviewPage;
