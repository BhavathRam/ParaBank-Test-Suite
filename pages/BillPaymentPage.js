const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { payee } = require("../utils/testData");

class BillPaymentPage extends HomePage {
  async pay(from, amount, changes = {}, double = false) {
    await this.go("billpay");
    const { verify, ...fields } = changes;
    const data = { ...payee, ...fields };
    for (const [key, value] of Object.entries(data)) {
      const input =
        key === "phone"
          ? this.panel
              .locator("tr")
              .filter({ hasText: "Phone" })
              .locator("input")
          : this.field("payee." + key);
      await input.fill(value);
    }
    await this.field("verifyAccount").fill(
      data.accountNumber ? (verify ?? data.accountNumber) : "",
    );
    await this.field("amount").fill(amount);
    await this.choose("[name=fromAccountId]", from);
    this.log("Submit bill payment of " + amount);
    await this.panel
      .locator("input[type=button],input[type=submit]")
      .click({ clickCount: double ? 2 : 1 });
  }
  async success() {
    await expect(
      this.panel.getByText("Bill Payment Complete", { exact: true }),
    ).toBeVisible();
  }
}
module.exports = BillPaymentPage;
