const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { cents } = require("../utils/helpers");

class OpenAccountPage extends HomePage {
  async form(source) {
    await this.go("openaccount");
    await this.choose("#fromAccountId", source);
    return cents((await this.panel.innerText()).match(/\$[\d,.]+/)[0]);
  }
  async open(source, type = "SAVINGS", double = false, reject = false) {
    this.minimum = await this.form(source);
    await this.choose("#type", { label: type });
    this.log("Open " + type + " account");
    const button = this.panel.locator("input[type=button],input[type=submit]");
    await button.click({ clickCount: double ? 2 : 1 });
    if (reject) {
      await expect
        .soft(this.panel)
        .toContainText(/insufficient|error|cannot|failed/i, {
          useInnerText: true,
          timeout: 4000,
        });
      return;
    }
    const link = this.page.locator("#newAccountId");
    await expect(link).toHaveText(/^\d+$/);
    const id = await link.innerText();
    expect(id).not.toBe(source);
    return id;
  }
}
module.exports = OpenAccountPage;
