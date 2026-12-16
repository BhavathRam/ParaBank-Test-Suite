const profiles = require("../environments.json");
function settings(env = process.env) {
  const name = env.TEST_ENV || "demo";
  if (!Object.hasOwn(profiles, name)) throw Error("Unknown TEST_ENV: " + name);
  const p = profiles[name];
  function normalize(value, key) {
    if (!value)
      throw Error(
        "Configure " +
          key +
          " for " +
          name +
          " in environments.json or the environment",
      );
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw Error("Expected plain HTTP URL for " + key);
    url.pathname = url.pathname
      .replace(/\/index\.htm$/, "/")
      .replace(/\/?$/, "/");
    return url.href;
  }
  const baseURL = normalize(
    env.BASE_URL || env["PARABANK_" + name.toUpperCase() + "_URL"] || p.baseURL,
    "BASE_URL",
  );
  const apiBaseURL = normalize(
    env.API_BASE_URL ||
      env["PARABANK_" + name.toUpperCase() + "_API_URL"] ||
      (env.BASE_URL || !p.apiBaseURL
        ? new URL("services/bank/", baseURL).href
        : p.apiBaseURL),
    "API_BASE_URL",
  );
  function integer(key, def, min) {
    const n = Number(env[key] ?? def);
    if (!Number.isSafeInteger(n) || n < min) throw Error("Invalid " + key);
    return n;
  }
  const browser = env.DEFAULT_BROWSER || p.browser;
  if (!["chromium", "firefox", "webkit"].includes(browser))
    throw Error("Unknown default browser");
  return {
    name,
    baseURL,
    apiBaseURL,
    browser,
    headless: env.HEADLESS === undefined ? p.headless : env.HEADLESS === "true",
    workers: integer("WORKERS", p.workers, 1),
    retries: integer("RETRIES", p.retries, 0),
    testDelay: integer("TEST_DELAY", p.testDelay, 0),
    blockedRetryEnabled:
      (env.BLOCKED_RETRY_ENABLED ?? String(p.blockedRetryEnabled)) === "true",
    blockedRetryCount: integer("BLOCKED_RETRY_COUNT", p.blockedRetryCount, 0),
    blockedRetryDelay: integer("BLOCKED_RETRY_DELAY", p.blockedRetryDelay, 0),
    logLevel: env.LOG_LEVEL || p.logLevel,
    requestDelay: integer("REQUEST_DELAY", p.requestDelay, 0),
    rateLimitDelay: integer("RATE_LIMIT_DELAY", p.rateLimitDelay, 1),
    maxRateLimitRetries: integer(
      "MAX_RATE_LIMIT_RETRIES",
      p.maxRateLimitRetries,
      0,
    ),
    apiTimeout: integer("API_TIMEOUT", p.apiTimeout, 1),
  };
}
module.exports = settings;
