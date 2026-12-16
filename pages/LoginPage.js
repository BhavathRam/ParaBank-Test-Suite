const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");

class LoginPage extends HomePage {
  /** Login errors can appear outside the right panel, so search the whole page. */
  get errors() {
    return this.page.locator(".error:visible");
  }
  get usernameInput() {
    return this.field("username");
  }
  get passwordInput() {
    return this.field("password");
  }
  get loginButton() {
    return this.page.locator("#loginPanel input[type=submit]");
  }
  async logout() {
    this.log("Log out");
    await this.page.getByRole("link", { name: "Log Out" }).click();
    await expect(this.usernameInput).toBeVisible();
  }
  async login(username, password) {
    this.log("Submit login");
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
  async isLoggedIn() {
    return this.page.getByRole("link", { name: "Log Out" }).isVisible();
  }
  async expectLoggedIn() {
    await expect(this.panel).toContainText("Accounts Overview");
  }
  async expectLoginFormVisible() {
    await expect(this.usernameInput).toBeVisible();
  }
  async expectPasswordMasked() {
    await expect(this.passwordInput).toHaveAttribute("type", "password");
  }
  /** After logging out, going back must not reveal account data. */
  async expectNoAccountDataAfterBack() {
    await this.page.goBack();
    await this.page.reload();
    await expect(this.page.locator("#accountTable")).toHaveCount(0);
    await this.expectLoginFormVisible();
  }
}
module.exports = LoginPage;
