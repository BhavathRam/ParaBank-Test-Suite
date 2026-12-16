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
    // Capture a screenshot whenever the test body failed, including cases
    // marked test.fail() for a known defect, so the report shows the evidence.
    if (["failed", "timedOut"].includes(info.status) && !page.isClosed()) {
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
const MODULES = {
  ACC: "accounts",
  REG: "registration",
  LOGIN: "login",
  FT: "transfer",
  BP: "billpay",
  AO: null,
  EXT: "extended",
  E2E: "e2e",
};

// Title and tags for a case ID, read from the catalog so the code and
// TestCases documentation cannot drift apart.
function caseInfo(id) {
  const c = cases.find((x) => x.id === id);
  if (!c) throw Error("Unknown test case: " + id);
  const group = id.split("_")[1];
  const n = Number(id.slice(-3));
  const module =
    group === "AO"
      ? n >= 5 && n <= 18
        ? "history"
        : "overview"
      : MODULES[group];
  return {
    title: id + " " + c.title,
    tag: [
      "@regression",
      "@ui",
      "@module_" + module,
      "@" + group.toLowerCase(),
      // UI smoke is the first case of each group except the extended checks.
      ...(n === 1 && group !== "EXT" ? ["@smoke"] : []),
    ],
  };
}

/**
 * Returns a `caseTest(id, body)` function bound to a spec's known defects.
 * Title and tags come from the catalog. A case listed in `defects` keeps its
 * original expectations and is declared with test.fail(): it passes while the
 * defect exists and reports an unexpected pass once the product is fixed.
 */
function defineCases(defects = {}) {
  return (id, body) => {
    const { title, tag } = caseInfo(id);
    const defect = defects[id];
    if (defect)
      test.fail(
        title,
        { tag, annotation: { type: "defect", description: defect } },
        body,
      );
    else test(title, { tag }, body);
  };
}

module.exports = { test, caseInfo, defineCases, expect };
