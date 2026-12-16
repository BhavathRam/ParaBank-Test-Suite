const { test: base, expect } = require("@playwright/test");
const HomePage = require("../pages/HomePage");
const RegistrationPage = require("../pages/RegistrationPage");
const LoginPage = require("../pages/LoginPage");
const AccountOverviewPage = require("../pages/AccountOverviewPage");
const OpenAccountPage = require("../pages/OpenAccountPage");
const TransferFundsPage = require("../pages/TransferFundsPage");
const BillPaymentPage = require("../pages/BillPaymentPage");
const TransactionHistoryPage = require("../pages/TransactionHistoryPage");
const cases = require("./testData").cases;
const test = base.extend({
  bank: async ({ page }, use, info) => {
    await require("./recovery").check(base, info);
    const log = (message) =>
      info.annotations.push({ type: "action", description: message });
    page.on("response", (response) => {
      if (response.status() === 429)
        log(
          "Blocked by rate limit until " +
            require("./recovery").pause(response.headers()["retry-after"]),
        );
      if (response.status() >= 400)
        log(
          "HTTP " +
            response.status() +
            " for " +
            response.request().resourceType(),
        );
    });
    page.on("pageerror", () => log("Uncaught browser error"));
    const home = new HomePage(page, log);
    const registration = new RegistrationPage(page, log);
    const login = new LoginPage(page, log);
    const overview = new AccountOverviewPage(page, log);
    const accounts = new OpenAccountPage(page, log);
    const transfer = new TransferFundsPage(page, log);
    const bills = new BillPaymentPage(page, log);
    const history = new TransactionHistoryPage(page, log);
    const setup = async (pair = false) => {
      await registration.create();
      const initial = await overview.read();
      const a = Object.keys(initial)[0];
      const b = pair ? await accounts.open(a) : undefined;
      return { a, b, before: pair ? await overview.read() : initial };
    };
    await use({
      page,
      home,
      registration,
      login,
      overview,
      accounts,
      transfer,
      bills,
      history,
      setup,
    });
    if (info.status !== info.expectedStatus && !page.isClosed()) {
      try {
        if (
          await page
            .getByText("Performing security verification", { exact: true })
            .isVisible()
        )
          log("Blocked by site verification during setup");
        await info.attach("Failure", {
          body: await page.screenshot({
            fullPage: true,
            mask: [page.locator("input[type=password],input[name*=ssn]")],
            timeout: 5000,
          }),
          contentType: "image/png",
        });
      } catch {
        log("Screenshot unavailable");
      }
    }
  },
});
function scenario(group, n, run) {
  const id = "TC_" + group + "_" + String(n).padStart(3, "0");
  const c = cases.find((c) => c.id === id);
  test(
    id + " " + c.title,
    {
      tag: [
        "@regression",
        "@ui",
        "@module_" +
          {
            ACC: "accounts",
            REG: "registration",
            LOGIN: "login",
            FT: "transfer",
            BP: "billpay",
            AO: n >= 5 && n <= 18 ? "history" : "overview",
            EXT: "extended",
            E2E: "e2e",
          }[group],
        "@" + group.toLowerCase(),
        ...(n === 1 && group !== "EXT" ? ["@smoke"] : []),
      ],
    },
    async ({ bank }) => run(bank),
  );
}
module.exports = { test, scenario, expect };
