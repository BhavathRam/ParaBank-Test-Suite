const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { cents } = require("../utils/helpers");

class OpenAccountPage extends HomePage {
  get typeOptions() {
    return this.page.locator("#type option");
  }
  get fundingOptions() {
    return this.page.locator("#fromAccountId option");
  }
  get submitButton() {
    return this.panel.locator("input[type=button],input[type=submit]");
  }
  get newAccountLink() {
    return this.page.locator("#newAccountId");
  }
  /** Open the form with `source` selected; returns the opening deposit in cents. */
  async form(source) {
    await this.go("openaccount");
    await this.choose("#fromAccountId", source);
    return cents((await this.panel.innerText()).match(/\$[\d,.]+/)[0]);
  }
  /**
   * Open an account. Returns the new account number, or undefined when
   * `reject` is true and the application refuses the request.
   */
  async open(source, type = "SAVINGS", double = false, reject = false) {
    this.minimum = await this.form(source);
    await this.choose("#type", { label: type });
    this.log("Open " + type + " account");
    await this.submitButton.click({ clickCount: double ? 2 : 1 });
    if (reject) {
      await this.expectPanelText(/insufficient|error|cannot|failed/i);
      return;
    }
    await expect(this.newAccountLink).toHaveText(/^\d+$/);
    const id = await this.newAccountLink.innerText();
    expect(id).not.toBe(source);
    return id;
  }
  async expectAccountTypes(types) {
    await expect(this.typeOptions).toHaveText(types);
  }
  /** The funding dropdown lists exactly the customer's own accounts. */
  async expectFundingAccounts(ids) {
    const shown = await this.fundingOptions.allTextContents();
    expect(shown.sort()).toEqual([...ids].sort());
  }
  /** Follow the confirmation link and check the type of the new account. */
  async expectNewAccountType(type) {
    await this.newAccountLink.click();
    await expect(this.page.locator("#accountType")).toHaveText(type);
  }
}
module.exports = OpenAccountPage;
