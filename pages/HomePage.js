class HomePage {
  constructor(page, log) {
    this.page = page;
    this.log = log;
    this.panel = page.locator("#rightPanel");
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
}
module.exports = HomePage;
