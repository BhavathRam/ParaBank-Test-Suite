const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");

class LoginPage extends HomePage {
  async logout() {
    this.log("Log out");
    await this.page.getByRole("link", { name: "Log Out" }).click();
    await expect(this.field("username")).toBeVisible();
  }
  async login(username, password) {
    this.log("Submit login");
    await this.field("username").fill(username);
    await this.field("password").fill(password);
    await this.page.locator("#loginPanel input[type=submit]").click();
  }
}
module.exports = LoginPage;
