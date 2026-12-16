const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { cents } = require("../utils/helpers");

class AccountOverviewPage extends HomePage {
  async read(refresh = false) {
    if (refresh) await this.page.reload();
    else await this.go("overview");
    const rows = this.page.locator("#accountTable tbody tr");
    await expect(rows.first().locator("a")).toBeVisible();
    const list = await rows.evaluateAll((rs) =>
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
}
module.exports = AccountOverviewPage;
