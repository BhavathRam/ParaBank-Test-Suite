// npm run check runs offline. npm run check:reports validates saved evidence.
if (process.argv.includes("--check")) {
  checkFramework();
  checkDashboard();
  checkCoverage();
} else {
  checkReport();
}

function checkFramework() {
  const { test } = require("node:test");
  const assert = require("node:assert/strict");
  const { cents, dollars } = require("./helpers");
  const { sanitize } = require("./sanitizer");
  const cases = require("./testData").cases;
  test("US currency, negatives and cent boundaries", () => {
    assert.equal(cents("$1,234.56"), 123456);
    assert.equal(cents("-$0.01"), -1);
    assert.equal(cents("$0.10") + cents("$0.20"), 30);
    assert.equal(dollars(1), "0.01");
    assert.throws(() => cents("0.001"));
    assert.throws(() => cents("ABC"));
  });
  test("sensitive lines never reach text logs", () => {
    const sample = [
      "password=pretend",
      'Fill "pretend"',
      "customer.ssn pretend",
      "Authorization: pretend",
      "Cookie: pretend",
      "Qa!pretend",
      "qa!pretend",
      "A1!pretend",
      "WrongValue",
      "Mismatch",
    ];
    for (const line of sample) assert.equal(sanitize(line), "[REDACTED]");
    assert.equal(
      sanitize("Expected: 100\nReceived: 200"),
      "Expected: 100\nReceived: 200",
    );
  });
  test("all cases have unique IDs and instructions", () => {
    assert.equal(cases.length, 117);
    assert.equal(new Set(cases.map((c) => c.id)).size, 117);
    for (const row of cases) {
      assert.match(row.id, /^TC_[A-Z0-9]+_\d{3}$/);
      for (const key of ["title", "steps", "expected", "type"])
        assert.ok(row[key]);
    }
  });
  test("generated credentials are redacted", () => {
    const { redactValues } = require("./sanitizer");
    const line = redactValues("Qa!12345678-a 123456789 A1!xxxx");
    assert.equal(line, "[REDACTED] [REDACTED] [REDACTED]");
    assert.equal(redactValues(line), line);
  });

  const settings = require("./environment");
  test("environment selection requires configured targets and never mixes QA with demo", () => {
    assert.throws(() => settings({ TEST_ENV: "production" }), /Unknown/);
    assert.throws(() => settings({ TEST_ENV: "qa" }), /BASE_URL/);
    const qa = settings({
      TEST_ENV: "qa",
      BASE_URL: "https://example.invalid/parabank/index.htm",
      WORKERS: "3",
    });
    assert.equal(
      qa.apiBaseURL,
      "https://example.invalid/parabank/services/bank/",
    );
    assert.equal(qa.workers, 3);
    assert.throws(
      () => settings({ BASE_URL: "https://person:secret@example.invalid/" }),
      /plain HTTP/,
    );
  });

  test("API and integration IDs are continuous", () => {
    for (const layer of ["API", "INT"]) {
      const expected = Array.from(
        { length: 10 },
        (_, i) => "TC_" + layer + "_" + String(i + 1).padStart(3, "0"),
      );
      assert.deepEqual(
        cases
          .filter((c) => c.id.startsWith("TC_" + layer + "_"))
          .map((c) => c.id),
        expected,
      );
    }
  });
  test("rate limiting waits after responses and retries only eligible reads", async () => {
    const { paced, delayFor } = require("./recovery");
    const options = {
      requestDelay: 3,
      rateLimitDelay: 60,
      maxRateLimitRetries: 2,
    };
    const delays = [];
    const next = [429, 200];
    const response = await paced(
      async () => {
        const status = next.shift();
        return { status: () => status, headers: () => ({}) };
      },
      "GET",
      () => {},
      options,
      async (ms) => delays.push(ms),
    );
    assert.equal(response.status(), 200);
    assert.deepEqual(delays, [3, 60, 3]);
    assert.equal(delayFor("90", 60000), 90000);
    assert.equal(delayFor("bad", 60000), 60000);
    assert.equal(delayFor("Thu, 01 Jan 1970 00:02:00 GMT", 60000, 0), 120000);
  });

  test("recovery replaces only selected browser results and retains evidence", () => {
    const { merge, outcome } = require("./recovery");
    const old = {
      title: "TC_ACC_003 Types",
      browser: "chromium",
      status: "blocked",
      image: "first.png",
    };
    const other = { ...old, browser: "webkit", status: "failed" };
    const pass = { ...old, status: "passed", image: "" };
    const rows = merge([old, other], [old], [pass]);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].history[0].image, "first.png");
    assert.equal(rows[0].retry, 1);
    assert.equal(rows[1], other);
    assert.throws(() => merge([old], [old], [other]));
    assert.equal(outcome([old]), 2);
    assert.equal(outcome([old, other]), 1);
    assert.equal(outcome([pass]), 0);
  });
}

function checkDashboard() {
  const assert = require("node:assert/strict");
  const { test } = require("node:test");
  const dashboard = require("./dashboard");
  test("dashboard hides raw errors and links screenshots without logs", () => {
    const row = {
      title: "TC_FT_004 Negative transfer",
      browser: "chromium",
      module: "transfer",
      status: "failed",
      retry: 0,
      duration: 1100,
      failure: "<script>test()</script>",
      image: "case.png",
      file: "case.log",
    };
    const html = dashboard([
      row,
      { ...row, status: "passed", failure: "", retry: 1, image: "" },
    ]);
    assert.doesNotMatch(html, /Error details|test\(\)|<details>/);
    assert.ok(html.includes("<th>Test scenario</th><th>Test steps</th>"));
    assert.ok(html.includes("<li>Enter -100</li>"));
    assert.ok(html.includes("<th>Reason</th>"));
    assert.ok(html.includes("50.0%"));
    assert.equal(html.match(/src="case.png"/g).length, 1);
    assert.doesNotMatch(html, /View log|test-logs|case[.]log/i);
  });
  test("empty selection has no invalid rate", () =>
    assert.ok(dashboard([]).includes("N/A")));

  test("API failures show sanitized evidence without screenshots", () => {
    const html = dashboard([
      {
        title: "TC_API_004 Transfer",
        module: "transfer",
        browser: "api",
        kind: "API",
        status: "failed",
        duration: 11,
        retry: 0,
        evidence: ["POST transfer HTTP 500"],
        failure: "internal error has occurred",
      },
    ]);
    assert.match(html, /POST transfer HTTP 500/);
    assert.match(html, /N\/A/);
    assert.doesNotMatch(html, /<img |Error details|View log/);
  });

  test("rejected amount failures include observed account changes", () => {
    const reason = dashboard.reasonFor({
      kind: "API",
      status: "failed",
      failure:
        'Expected rejection\nReceived: 200\n-   "123": 100\n+   "123": 300',
    });
    assert.match(reason, /accepted the invalid request/);
    assert.ok(reason.includes("Expected $1.00, observed $3.00."));
  });
}

function checkCoverage() {
  // Use Playwright discovery to catch missing, duplicated or orphaned automation.
  const { execFileSync } = require("node:child_process");
  const assert = require("node:assert/strict");
  const cases = require("./testData").cases;
  const report = JSON.parse(
    execFileSync(
      process.execPath,
      [
        require.resolve("@playwright/test/cli"),
        "test",
        "--list",
        "--reporter=json",
      ],
      { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
    ),
  );
  function collect(suite) {
    return [...(suite.specs || []), ...(suite.suites || []).flatMap(collect)];
  }
  const specs = collect(report);
  const ids = specs.map((s) => s.title.split(" ")[0]);
  assert.deepEqual(ids.sort(), cases.map((c) => c.id).sort());
  for (const spec of specs)
    assert.deepEqual(
      spec.tests.map((t) => t.projectName).sort(),
      spec.title.startsWith("TC_API_")
        ? ["api"]
        : ["chromium", "firefox", "webkit"],
    );
  console.log(
    specs.length + " unique scenarios across API and browser projects",
  );
}

function checkReport() {
  const fs = require("node:fs");
  const assert = require("node:assert/strict");
  const results = JSON.parse(fs.readFileSync("reports/results.json", "utf8"));
  const dashboard = fs.readFileSync("reports/html/index.html", "utf8");
  for (const row of results) {
    const id = row.title.split(" ")[0];
    assert.ok(dashboard.includes(id), id + " missing from report");
    const log = fs.readFileSync("logs/test-logs/" + row.file, "utf8");
    assert.ok(
      !/Qa!|A1!x|Test@\d+|WrongValue|123456789/i.test(log),
      id + " contains a sensitive value",
    );
    assert.ok(
      !dashboard.includes("../../logs/test-logs/" + row.file),
      "Unexpected log link for " + id,
    );
    if (row.kind === "API") {
      assert.ok(!row.image);
      continue;
    }
    if (["failed", "timedOut"].includes(row.status)) {
      assert.ok(
        row.image && dashboard.includes(row.image),
        "Missing failure image for " + id,
      );
      const image = fs.readFileSync("reports/html/" + row.image);
      assert.equal(image.subarray(1, 4).toString(), "PNG");
    }
  }
  for (const name of ["execution", "error"]) {
    const contents = fs.readFileSync("logs/" + name + ".log", "utf8");
    assert.ok(
      !/Qa!|A1!x|Test@\d+|WrongValue|123456789/i.test(contents),
      "Sensitive value in " + name,
    );
  }
  console.log(
    "Verified report evidence and checked logs for " +
      results.length +
      " attempts.",
  );
}

if (process.argv.includes("--check")) {
  const { test } = require("node:test");
  const assert = require("node:assert/strict");
  test("failure reviews keep manual edits and use only final eligible results", async (t) => {
    const Excel = require("exceljs");
    const fs = require("node:fs");
    const path = require("node:path");
    const { updateDefects } = require("./defects");
    const dir = fs.mkdtempSync(
      path.join(require("node:os").tmpdir(), "pb-review-"),
    );
    const file = path.join(dir, "review.xlsx");
    t.after(() => {
      fs.rmSync(file, { force: true });
      fs.rmdirSync(dir);
    });
    const book = new Excel.Workbook();
    book.addWorksheet("Defect report").addRow(["D20", "TC_API_006"]);
    await book.xlsx.writeFile(file);
    const failure = {
      title: "TC_API_006 example",
      browser: "api",
      environment: "demo",
      status: "failed",
      failure: "Expected rejection\nReceived: 200\npassword: secret",
    };
    const rows = [
      failure,
      { ...failure, status: "passed" },
      { ...failure, browser: "b", status: "blocked" },
      { ...failure, browser: "c", failure: "HTTP 429" },
      { ...failure, browser: "d", status: "skipped" },
      {
        ...failure,
        browser: "e",
        failure: "worker process exited unexpectedly",
      },
    ];
    assert.equal(await updateDefects(rows, file), 0);
    await updateDefects([failure], file);
    const read = async () => {
      const w = new Excel.Workbook();
      await w.xlsx.readFile(file);
      return w.getWorksheet("Failure review");
    };
    const first = await read();
    first.getCell("M2").value = "Reviewed";
    first.getCell("N2").value = "Keep this";
    first.getCell("N2").note = "Manual note";
    await first.workbook.xlsx.writeFile(file);
    await updateDefects([failure, failure], file);
    const sheet = await read();
    assert.equal(sheet.rowCount, 2);
    assert.equal(sheet.getCell("A2").text, "D21");
    assert.equal(sheet.getCell("E2").text, "D20");
    assert.equal(sheet.getCell("M2").text, "Reviewed");
    assert.equal(sheet.getCell("N2").text, "Keep this");
    assert.equal(sheet.getCell("N2").note, "Manual note");
    assert.ok(!JSON.stringify(sheet.getRow(2).values).includes("secret"));
  });
}
