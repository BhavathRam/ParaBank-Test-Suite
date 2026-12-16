const escapeHTML = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function statusLabel(status) {
  return (
    {
      passed: "PASS",
      failed: "FAIL",
      skipped: "SKIPPED",
      timedOut: "TIMEOUT",
      interrupted: "INTERRUPTED",
      blocked: "BLOCKED",
    }[status] || escapeHTML(status)
  );
}
const catalog = new Map(require("./testData").cases.map((c) => [c.id, c]));
const { redactValues } = require("./sanitizer");
function stepsFor(c) {
  if (!c) return "&mdash;";
  const steps = c.steps
    .replace(
      /password Test@\d+ and confirmation Test@\d+/gi,
      "a password and a different confirmation",
    )
    .split(/\n+|(?<=\.)\s+(?=[A-Z])/)
    .map((s) => s.replace(/^\d+\.\s*/, "").trim())
    .filter(Boolean);
  return (
    "<ol>" +
    steps.map((s) => "<li>" + escapeHTML(redactValues(s)) + "</li>").join("") +
    "</ol>"
  );
}
function reasonFor(r, c) {
  if (r.status === "passed")
    return r.retry
      ? "Passed on retry after " +
          (r.previousStatus === "blocked"
            ? "a blocked attempt."
            : "an earlier failure.")
      : "";
  if (r.reason) return redactValues(r.reason);
  if (r.status === "blocked")
    return "Site verification blocked registration before the scenario could run.";

  const error = r.failure || "";
  const diffs = [...error.matchAll(/^([-+])\s+"(\d+)": (-?\d+)/gm)];
  const changes = diffs
    .filter((d) => d[1] === "-")
    .map((d) => {
      const actual = diffs.find((a) => a[1] === "+" && a[2] === d[2]);
      return actual
        ? "Expected $" +
            (d[3] / 100).toFixed(2) +
            ", observed $" +
            (actual[3] / 100).toFixed(2) +
            "."
        : "";
    })
    .filter(Boolean)
    .map((change) => change.replaceAll("$-", "-$"));
  const withBalances = (message) => [message, ...changes].join(" ");

  if (r.kind === "API" && error.includes("server error"))
    return "The service returned a server error instead of a validation response.";
  if (/net::|page.goto: Timeout/i.test(error))
    return "The browser could not load the application.";
  if (
    /Transaction Results\s+Date\s+Transaction\s+Debit[^\n]*Credit[^\n]*"/.test(
      error,
    )
  ) {
    return c?.id === "TC_AO_012"
      ? "The search returned an empty table without a no-match message."
      : "The search returned an empty table without explaining the invalid dates.";
  }
  if (/internal error has occurred/i.test(error))
    return "ParaBank displayed an internal error instead of the expected result.";
  if (/Expected substring: .Welcome qa/i.test(error))
    return "Registration did not reach the welcome page.";
  if (
    /Transfer Complete!/.test(error) &&
    /invalid|required|insufficient/i.test(error)
  )
    return withBalances(
      "ParaBank confirmed the transfer instead of rejecting the amount.",
    );
  if (/Account Opened!/.test(error) && /insufficient/i.test(error))
    return withBalances(
      "ParaBank opened the account despite insufficient funding.",
    );
  if (r.kind === "API" && error.includes("Expected rejection")) {
    const accepted = /Received:\s+2\d\d/.test(error);
    const detail = accepted
      ? "The service accepted the invalid request."
      : "The service did not return the expected client error.";
    return withBalances(detail);
  }
  if (changes.length) return "Account balance differed. " + changes.join(" ");
  if (c?.id === "TC_REG_009" && /account was created successfully/i.test(error))
    return "Registration succeeded below the assumed minimum password length. Confirm the policy.";
  if (c?.id === "TC_REG_010" && error.includes("Signing up is easy"))
    return "The form remained visible without the expected confirmation or length warning.";
  if (
    error.includes("locator('.error") &&
    error.includes("element(s) not found")
  )
    return "No validation message appeared. " + (c?.expected || "");
  if (r.status === "skipped") return "Skipped.";
  if (r.status === "interrupted")
    return "Execution stopped before the test finished.";
  if (/TimeoutError|timed out/i.test(error))
    return "The browser timed out waiting for the next action.";
  return c
    ? "Expected result was not observed. " + c.expected
    : "The scenario did not meet its expected result.";
}
function renderRow(r) {
  const [id, ...name] = r.title.split(" ");
  const c = catalog.get(id);
  const reason = reasonFor(r, c);
  const kind = r.kind || "UI";
  const evidence =
    r.status !== "passed" && r.evidence?.length
      ? "<small>" +
        r.evidence.slice(-3).map(escapeHTML).join("<br>") +
        "</small>"
      : "";
  const screenshot = r.image
    ? '<a href="' +
      escapeHTML(r.image) +
      '"><img loading="lazy" alt="Failure screenshot" src="' +
      escapeHTML(r.image) +
      '"></a>'
    : "";
  return `<tr data-kind="${kind}" data-browser="${r.browser}" data-result="${r.status}">
<td><strong>${escapeHTML(id)}</strong><br>${escapeHTML(r.module)}</td>
<td>${escapeHTML(name.join(" "))}</td>
<td>${stepsFor(c)}</td>
<td>${kind}</td><td>${kind === "API" ? "N/A" : escapeHTML(r.browser)}</td>
<td><span class="${r.status}">${statusLabel(r.status)}</span></td><td>${r.retry || 0}</td>
<td>${(r.duration / 1000).toFixed(2)} s</td>
<td>${escapeHTML(reason) || "&mdash;"}${screenshot}${evidence}</td></tr>`;
}
function dashboard(rows, caption = new Date().toISOString()) {
  const cfg = require("./environment")();
  rows = rows.map((r) =>
    r.failure?.includes("Blocked during registration by site verification")
      ? { ...r, status: "blocked" }
      : r,
  );
  const blocked = rows.filter((r) => r.status === "blocked").length;
  const count = (status) => rows.filter((r) => r.status === status).length;
  const passed = count("passed"),
    skipped = count("skipped");
  const rate =
    rows.length > skipped + blocked
      ? ((passed * 100) / (rows.length - skipped - blocked)).toFixed(1) + "%"
      : "N/A";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ParaBank | Test results</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#17334c;background:#f1f5f8;font:15px/1.5 system-ui}
main{margin:auto;max-width:1440px;padding:3vw}header{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap}
h1{font-size:1.75rem;margin:0}time,td:first-child{color:#516477}strong{color:#183f5e}
section{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0}
article{background:white;border:1px solid #dee6ee;border-radius:8px;flex:1;padding:16px;min-width:130px}
b{display:block;font-size:1.7rem}input,select{font:inherit;padding:9px;border:1px solid #c7d3de;border-radius:5px;margin:0 0 14px}
div{overflow:auto}table{width:100%;background:white;border-collapse:collapse}th,td{text-align:left;padding:14px;border-bottom:1px solid #e0e7ee}
th{background:#183f5e;color:white;white-space:nowrap}span{font-weight:600;color:#ad3030}
span{display:inline-block;padding:3px 10px;border-radius:14px;background:#ffe7e7;font-size:13px}.passed{color:#067451;background:#def7eb}.skipped,.blocked{color:#736118;background:#fff1c7}
article:nth-child(2) b{color:#067451}article:nth-child(3) b{color:#ad3030}td:nth-child(4){text-transform:capitalize}td:nth-child(6){white-space:nowrap}td:nth-child(3){width:30%}td:last-child{width:23%}td:nth-child(2){width:18%}ol{padding-left:18px;margin:0}li+li{margin-top:3px}li::marker{color:#427196;font-weight:600}input{width:260px}table{min-width:1060px}td{vertical-align:top;font-size:14px;padding:12px;overflow-wrap:anywhere}td:first-child,td:nth-child(4),td:nth-child(5){white-space:nowrap}
small{display:block;margin-top:8px;color:#506278}td:nth-child(6){white-space:nowrap}img{display:block;width:150px;max-width:100%;border:1px solid #ccd6df;margin-top:6px}a{color:#1260aa;cursor:pointer}
</style></head><body><main><header><h1>ParaBank Automation Execution Report</h1><time>${escapeHTML(caption)}</time></header><p>${escapeHTML(cfg.name.toUpperCase())} &middot; ${escapeHTML(cfg.baseURL)}</p>
<section>${Object.entries({
    "Total tests": rows.length,
    Passed: passed,
    Failed: rows.length - passed - skipped - blocked,
    Skipped: skipped,
    Blocked: blocked,
    "Pass rate": rate,
  })
    .map(
      ([label, value]) =>
        "<article>" + label + "<b>" + value + "</b></article>",
    )
    .join("")}</section>
<input aria-label="Search cases" id="query" type="search" placeholder="Case, module or browser">
<select aria-label="Test type" id="kind"><option value="">All types</option><option>UI</option><option>API</option><option>Integration</option></select>
<select aria-label="Browser" id="browser"><option value="">All browsers</option><option>chromium</option><option>firefox</option><option>webkit</option><option value="api">N/A</option></select>
<select aria-label="Filter by status" id="status"><option value="">All results</option>${[...new Set(rows.map((r) => r.status))].map((s) => '<option value="' + escapeHTML(s) + '">' + statusLabel(s) + "</option>").join("")}</select>
<div><table><thead><tr><th>Test ID</th><th>Test scenario</th><th>Test steps</th><th>Test type</th><th>Browser</th><th>Status</th><th>Retries</th><th>Duration</th><th>Reason</th></tr></thead>
<tbody>${rows.map(renderRow).join("")}</tbody></table></div></main>
<script>
const query=document.querySelector('#query'),statusFilter=document.querySelector('#status')
const kindFilter=document.querySelector('#kind'),browserFilter=document.querySelector('#browser')
function filter(){for(const row of document.querySelectorAll('tbody tr'))row.hidden=Boolean(kindFilter.value&&row.dataset.kind!==kindFilter.value||browserFilter.value&&row.dataset.browser!==browserFilter.value||statusFilter.value && statusFilter.value!==row.dataset.result)||!row.textContent.toLowerCase().includes(query.value.toLowerCase())}
query.oninput=kindFilter.onchange=browserFilter.onchange=statusFilter.onchange=filter
</script></body></html>`;
}
module.exports = dashboard;
module.exports.reasonFor = reasonFor;
