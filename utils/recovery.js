const fs = require("node:fs");
const { setTimeout: sleep } = require("node:timers/promises");
const cfg = require("./environment")();
// Rate limiting shared by the UI and API clients.
const { createHash } = require("node:crypto");
const siteKey = createHash("sha256")
  .update(cfg.baseURL)
  .digest("hex")
  .slice(0, 16);
const file = "logs/cooldown-" + siteKey + ".txt";
function deadline() {
  return fs.existsSync(file) ? Number(fs.readFileSync(file, "utf8")) : 0;
}
function delayFor(header, fallback, now = Date.now()) {
  const value = String(header ?? "").trim();
  const delay = /^\d+$/.test(value)
    ? Number(value) * 1000
    : Date.parse(value) - now;
  return Number.isFinite(delay) && delay >= 0
    ? Math.max(fallback, delay)
    : fallback;
}
function pause(header) {
  const next = Math.max(
    deadline(),
    Date.now() + delayFor(header, cfg.rateLimitDelay),
  );
  fs.mkdirSync("logs", { recursive: true });
  fs.writeFileSync(file, String(next));
  return new Date(next).toISOString();
}
async function check(test, info) {
  await sleep(
    Math.max(
      cfg.testDelay,
      Math.min(cfg.rateLimitDelay, deadline() - Date.now()),
    ),
  );
  if (deadline() > Date.now()) {
    const description =
      "Blocked by rate limit until " + new Date(deadline()).toISOString();
    info.annotations.push({ type: "action", description });
    test.skip(true, description);
  }
}
async function paced(send, method, log, settings = cfg, wait = sleep) {
  for (let attempt = 0; ; attempt++) {
    const response = await send();
    await wait(settings.requestDelay);
    if (response.status() !== 429) return response;
    const header = response.headers()["retry-after"];
    const delay = delayFor(header, settings.rateLimitDelay);
    // Never repeat a submission. Persist long waits instead of overrunning the test timeout.
    if (
      method !== "GET" ||
      attempt >= settings.maxRateLimitRetries ||
      delay > settings.rateLimitDelay
    ) {
      log("Blocked by rate limit until " + pause(header));
      throw Error("HTTP 429 service cooldown");
    }
    log("Read retry after " + delay + " ms");
    await wait(delay);
  }
}

// Retry only selected cases and keep all unrelated results.
const dashboard = require("./dashboard");
const results = "reports/results.json";
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const id = (r) => r.title.split(" ")[0];
const key = (r) => r.browser + "/" + id(r);
const failed = (r) => ["failed", "timedOut", "interrupted"].includes(r.status);
function outcome(rows) {
  if (rows.some(failed)) return 1;
  return rows.some((r) => r.status !== "passed") ? 2 : 0;
}
function merge(rows, selected, attempts) {
  const updates = new Map(attempts.map((r) => [key(r), r]));
  if (
    attempts.length !== selected.length ||
    selected.some((r) => !updates.has(key(r)))
  )
    throw Error(
      "Retry case IDs or browser did not match the requested selection",
    );
  return rows.map((old) => {
    const next = updates.get(key(old));
    if (!next) return old;
    const { history = [], ...prior } = old;
    return {
      ...next,
      retry: (old.retry || 0) + 1,
      previousStatus: old.status,
      history: [...history, prior],
    };
  });
}
function publish(rows) {
  const xml = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  const cases = rows.map((r) => {
    const issue = failed(r)
      ? '<failure message="See execution report"/>'
      : r.status === "passed"
        ? ""
        : '<skipped message="' + xml(r.status) + '"/>';
    return (
      '<testcase classname="' +
      xml(r.browser + "." + r.module) +
      '" name="' +
      xml(r.title) +
      '" time="' +
      r.duration / 1000 +
      '">' +
      issue +
      "</testcase>"
    );
  });
  const failures = rows.filter(failed).length;
  const skipped = rows.filter(
    (r) => !failed(r) && r.status !== "passed",
  ).length;
  const suite =
    '<testsuite name="ParaBank" tests="' +
    rows.length +
    '" failures="' +
    failures +
    '" skipped="' +
    skipped +
    '">' +
    cases.join("\n") +
    "</testsuite>";
  fs.mkdirSync("reports/junit", { recursive: true });
  fs.writeFileSync("reports/junit/results.xml", suite);
  fs.writeFileSync("reports/html/index.html", dashboard(rows));
  fs.writeFileSync(results, JSON.stringify(rows, null, 2));
}
async function run(mode, args, launch) {
  const manual = mode !== "test";
  if (!manual) {
    if (args.some((a) => /^--retries(?:=|$)/.test(a)))
      throw Error("Use BLOCKED_RETRY_COUNT for targeted retries");
    const before = fs.existsSync(results) && fs.statSync(results).mtimeMs;
    const code = launch([...args, "--retries=0"]);
    if (!fs.existsSync(results) || before === fs.statSync(results).mtimeMs)
      throw Error("No fresh Playwright results");
    const initial = read(results);
    if (!initial.length || code > 1 || (code && !outcome(initial))) return 1;
  }
  if (!fs.existsSync(results))
    throw Error("Run the suite first to generate reports/results.json");
  let rows = read(results);
  if (rows.some((r) => r.environment !== cfg.name))
    throw Error("Select the original TEST_ENV");
  let pending = rows.filter((r) =>
    mode === "failed" ? failed(r) : r.status === "blocked",
  );
  if (manual && !pending.length) {
    console.log("No matching cases. Existing report unchanged.");
    return 0;
  }
  const limit =
    mode === "failed"
      ? 1
      : manual
        ? Math.max(1, cfg.blockedRetryCount)
        : cfg.blockedRetryEnabled
          ? cfg.blockedRetryCount
          : 0;
  for (let round = 0; round < limit && pending.length; round++) {
    const since = Date.now() - fs.statSync(results).mtimeMs;
    const delay = Math.max(
      deadline() - Date.now(),
      mode === "failed"
        ? 0
        : cfg.blockedRetryDelay - (manual && !round ? since : 0),
    );
    if (delay > cfg.rateLimitDelay + cfg.blockedRetryDelay) {
      console.log("Server cooldown still active. Retry later.");
      break;
    }
    if (delay > 0) {
      console.log("Waiting " + Math.ceil(delay / 1000) + "s before recovery");
      await sleep(delay);
    }
    const keys = new Set(pending.map(key));
    for (const browser of new Set(pending.map((r) => r.browser))) {
      const group = pending.filter((r) => r.browser === browser);
      if (
        !["api", "chromium", "firefox", "webkit"].includes(browser) ||
        group.some((r) => !/^TC_[A-Z]+_\d{3}$/.test(id(r)))
      )
        throw Error("Invalid retry selection");
      const batch = "retry-" + Date.now() + "-" + browser;
      const pattern = "\\b(" + group.map(id).join("|") + ")\\b";
      const code = launch(
        [
          "test",
          "--project=" + browser,
          "--grep",
          pattern,
          "--retries=0",
          "--workers=1",
        ],
        batch,
      );
      const attempts = read("logs/" + batch + ".json");
      if (code > 1 || (code && !outcome(attempts)))
        throw Error("Playwright error during recovery");
      rows = merge(rows, group, attempts);
      publish(rows);
    }
    pending = rows.filter((r) => keys.has(key(r)) && r.status === "blocked");
  }
  publish(rows);
  console.log(
    "Consolidated results",
    rows.reduce((a, r) => {
      a[r.status] = (a[r.status] || 0) + 1;
      return a;
    }, {}),
  );
  const count = await require("./defects").updateDefects(rows);
  console.log("Failure reviews updated:", count);
  return outcome(rows);
}
module.exports = {
  deadline,
  check,
  pause,
  delayFor,
  paced,
  run,
  merge,
  outcome,
  publish,
};
