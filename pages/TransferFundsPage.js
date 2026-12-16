const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");

class TransferFundsPage extends HomePage {
  async send(from, to, amount, double = false) {
    await this.go("transfer");
    await this.choose("#fromAccountId", from);
    await this.choose("#toAccountId", to);
    await this.page.locator("#amount").fill(amount);
    this.log("Submit transfer of " + amount);
    await this.panel
      .locator("input[type=submit],input[type=button]")
      .click({ clickCount: double ? 2 : 1 });
  }
  async success() {
    await expect(
      this.panel.getByRole("heading", { name: /^Transfer Complete!?$/i }),
    ).toBeVisible();
  }
}
module.exports = TransferFundsPage;
