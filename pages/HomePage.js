const { expect } = require("@playwright/test");

/**
 * Shared navigation and form helpers. Page objects extend this thin base only
 * for `panel`, `go()` and error assertions; page-specific locators and actions
 * live in each page object. Tests should call page-object methods, not locators.
 */
class HomePage {
  constructor(page, log) {
    this.page = page;
    this.log = log;
    this.panel = page.locator("#rightPanel");
  }
  /** Visible validation or application error messages in the main panel. */
  get errors() {
    return this.panel.locator(".error:visible");
  }
  async open() {
    await this.go("index");
  }
  async go(name) {
    this.log("Open " + name);
    await this.page.goto(name + ".htm");
  }
  field(name) {
    return this.page.locator('input[name="' + name + '"]');
  }
  async submit() {
    await this.panel.locator("input[type=submit]").click();
  }
  async choose(selector, value) {
    await this.page.locator(selector).selectOption(value);
  }
  /** Assert that the first visible error message matches `pattern`. */
  async expectError(pattern, timeout = 4000) {
    await expect(this.errors.first()).toContainText(pattern, { timeout });
  }
  /** Assert that the main panel text matches `pattern`. */
  async expectPanelText(pattern, timeout = 4000) {
    await expect(this.panel).toContainText(pattern, {
      timeout,
      useInnerText: true,
    });
  }
}
module.exports = HomePage;
