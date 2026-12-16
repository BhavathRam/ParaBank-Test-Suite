const { expect, test } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const cfg = require("./environment")();
const { paced } = require("./recovery");
const { createCustomer } = require("./testData");
const { cents } = require("./helpers");

class BankApi {
  constructor(request, info) {
    this.request = request;
    this.info = info;
  }
  log(message) {
    this.info.annotations.push({ type: "action", description: message });
  }

  async invoke(url, options, label) {
    const method = options.method || "GET";
    return paced(
      async () => {
        const start = Date.now();
        const r = await this.request.fetch(url, {
          ...options,
          timeout: cfg.apiTimeout,
        });
        const content = (r.headers()["content-type"] || "").split(";")[0];
        this.log(
          method +
            " " +
            label +
            " HTTP " +
            r.status() +
            " " +
            content +
            " " +
            (Date.now() - start) +
            "ms",
        );
        return r;
      },
      method,
      (message) => this.log(message),
    );
  }
  async register() {
    const password = "Qa!" + randomUUID().slice(0, 10);
    const form = { repeatedPassword: password };
    for (const [k, v] of Object.entries({
      ...createCustomer(),
      username: "qa" + randomUUID().replaceAll("-", "").slice(0, 14),
      password,
    }))
      form["customer." + k] = v;
    const url = new URL("register.htm", cfg.baseURL).href;
    this.credentials = { username: form["customer.username"], password };
    await this.invoke(url, {}, "registration form");
    const r = await this.invoke(url, { method: "POST", form }, "registration");
    const html = await r.text();
    if (
      r.status() === 403 &&
      /security verification|just a moment|cf-chl/i.test(html)
    )
      this.log("Blocked by site verification");
    expect(r.status(), "Registration response").toBe(200);
    expect(
      html.includes("Welcome " + form["customer.username"]),
      "Fictional customer registration",
    ).toBe(true);
    const overview = await this.invoke("overview.htm", {}, "overview");
    const match = (await overview.text()).match(
      /customers\/["']\s*\+\s*(\d+)\s*\+/,
    );
    if (!match)
      throw Error("The signed-in overview did not provide a customer ID");
    this.customerId = Number(match[1]);
    const accounts = await this.list();
    expect(accounts.length).toBeGreaterThan(0);
    this.a = accounts[0].id;
    this.start = cents(String(accounts[0].balance));
  }
  async loginAgain() {
    const logout = await this.invoke("logout.htm", {}, "logout");
    expect(logout.status()).toBe(200);
    const login = await this.invoke(
      "login.htm",
      { method: "POST", form: this.credentials },
      "login",
    );
    expect(login.status()).toBe(200);
    const body = await login.text();
    expect(
      body.includes("Accounts Overview"),
      "Signed-in account overview",
    ).toBe(true);
    expect(
      body.includes(String(this.customerId)),
      "Same customer after login",
    ).toBe(true);
  }
  async call(route, params, data) {
    return this.invoke(
      new URL(route, cfg.apiBaseURL).href,
      {
        method: params ? "POST" : "GET",
        params,
        data,
        headers: { Accept: "application/json" },
      },
      route.replace(/\d+/g, "#"),
    );
  }
  async json(r) {
    expect(r.status(), "Bank service HTTP status").toBe(200);
    expect(r.headers()["content-type"]).toMatch(/application\/json/i);
    try {
      return await r.json();
    } catch {
      throw Error("Expected a JSON bank response");
    }
  }
  async list() {
    const rows = await this.json(
      await this.call("customers/" + this.customerId + "/accounts"),
    );
    expect(Array.isArray(rows)).toBe(true);
    for (const row of rows) {
      expect(row.customerId).toBe(this.customerId);
      expect(Number.isInteger(row.id)).toBe(true);
      expect(Number.isFinite(row.balance)).toBe(true);
      expect(["CHECKING", "SAVINGS"]).toContain(row.type);
    }
    return rows;
  }
  async balances() {
    return Object.fromEntries(
      (await this.list()).map((r) => [r.id, cents(String(r.balance))]),
    );
  }
  async account(id = this.a) {
    const row = await this.json(await this.call("accounts/" + id));
    expect(row.id).toBe(Number(id));
    expect(row.customerId).toBe(this.customerId);
    return row;
  }
  async open(type = 1, source = this.a) {
    const row = await this.json(
      await this.call("createAccount", {
        customerId: this.customerId,
        newAccountType: type,
        fromAccountId: source,
      }),
    );
    expect(row.type).toBe(type === 1 ? "SAVINGS" : "CHECKING");
    expect(row.customerId).toBe(this.customerId);
    expect(row.id).not.toBe(source);
    this.b = row.id;
    return row.id;
  }
  transfer(amount, from = this.a, to = this.b) {
    return this.call("transfer", {
      fromAccountId: from,
      toAccountId: to,
      amount,
    });
  }
  async send(amount) {
    const res = await this.transfer(amount);
    expect(res.status()).toBe(200);
    const message = await res.text();
    expect(message).toMatch(/successfully transferred/i);
    for (const id of [this.a, this.b]) expect(message).toContain(String(id));
  }
  bill(amount, overrides = {}, accountId = this.a) {
    const payee = require("./testData").payee;
    const address = Object.fromEntries(
      Object.entries(payee)
        .filter(([k]) => k.startsWith("address."))
        .map(([k, v]) => [k.slice(8), v]),
    );
    return this.call(
      "billpay",
      { accountId, amount },
      {
        name: payee.name,
        accountNumber: Number(payee.accountNumber),
        phoneNumber: payee.phone,
        address,
        ...overrides,
      },
    );
  }
  async history(id = this.a, suffix = "") {
    const rows = await this.json(
      await this.call("accounts/" + id + "/transactions" + suffix),
    );
    expect(Array.isArray(rows)).toBe(true);
    for (const row of rows) {
      expect(row.accountId).toBe(Number(id));
      expect(Number.isInteger(row.id)).toBe(true);
      expect(["Credit", "Debit"]).toContain(row.type);
      expect(Number.isFinite(row.amount) && Number.isFinite(row.date)).toBe(
        true,
      );
      expect(typeof row.description).toBe("string");
    }
    return rows;
  }
  async reject(action) {
    const before = await this.balances();
    const history = await this.history();
    const res = await action();
    expect
      .soft(res.status(), "Expected rejection with a client error")
      .toBeGreaterThanOrEqual(400);
    expect
      .soft(res.status(), "Validation must not cause a server error")
      .toBeLessThan(500);
    expect
      .soft(await this.balances(), "Rejected request must preserve balances")
      .toEqual(before);
    expect(
      await this.history(),
      "Rejected request must not add postings",
    ).toEqual(history);
  }
}
/**
 * Defines one API test per catalog case. `defect` (optional) marks a known
 * product defect with test.fail(), like the UI specs do.
 */
function apiCase(id, run, defect) {
  const c = require("./testData").cases.find((c) => c.id === id);
  const title = id + " " + c.title;
  const tag = [
    "@api",
    "@regression",
    "@module_" + c.module,
    ...(c.smoke ? ["@smoke"] : []),
  ];
  const body = async ({ request }, info) => {
    await require("./recovery").check(test, info);
    const api = new BankApi(request, info);
    await api.register();
    await run(api);
  };
  if (defect)
    test.fail(
      title,
      { tag, annotation: { type: "defect", description: defect } },
      body,
    );
  else test(title, { tag }, body);
}
module.exports = { BankApi, apiCase, expect };
