const HomePage = require("./HomePage");
const { expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const { createCustomer } = require("../utils/testData");

class RegistrationPage extends HomePage {
  customer = createCustomer();
  username = "qa" + randomUUID().replaceAll("-", "").slice(0, 14);
  password = "Qa!" + randomUUID().slice(0, 10);
  async register(overrides = {}, confirmation) {
    await this.go("register");
    const data = {
      ...this.customer,
      username: this.username,
      password: this.password,
      ...overrides,
    };
    for (const [key, value] of Object.entries(data))
      await this.field("customer." + key).fill(value);
    await this.field("repeatedPassword").fill(confirmation ?? data.password);
    this.log("Submit registration");
    await this.submit();
  }
  async create() {
    await this.register();
    await expect(this.panel).toContainText("Welcome " + this.username);
  }
}
module.exports = RegistrationPage;
