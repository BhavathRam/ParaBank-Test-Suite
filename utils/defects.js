const Excel = require("exceljs");
const fs = require("node:fs");
const path = require("node:path");
const { cases } = require("./testData");
const { sanitize, redactValues } = require("./sanitizer");

const headers = [
  "Review ID",
  "Test Case ID",
  "Environment",
  "Browser",
  "Related defects",
  "Scenario",
  "Steps",
  "Expected",
  "Actual result",
  "Failure reason",
  "Screenshot",
  "Last failed (UTC)",
  "Status",
  "Reviewer comments",
];
function reviewSheet(book) {
  const existing = book.getWorksheet("Failure review");
  if (existing) {
    if (!headers.every((h, i) => existing.getRow(1).getCell(i + 1).text === h))
      throw Error(
        "Unexpected Failure review columns. Check the workbook before retrying.",
      );
    return existing;
  }
  const sheet = book.addWorksheet("Failure review", {
    views: [{ state: "frozen", xSplit: 2, ySplit: 1 }],
  });
  sheet.columns = headers.map((header, i) => ({
    header,
    width: [15, 20, 16, 15, 19, 36, 48, 40, 52, 40, 17, 25, 21, 40][i],
  }));
  sheet.getRow(1).height = 28;
  sheet.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF305674" },
    };
    c.alignment = { vertical: "middle" };
  });
  return sheet;
}

async function updateDefects(
  results,
  file = "docs/DefectReport.xlsx",
  date = new Date(),
) {
  // Only the final attempt for each environment, browser and case is relevant.
  const latest = new Map();
  for (const r of results)
    latest.set([r.title.split(" ")[0], r.environment, r.browser].join("|"), r);
  const failed = [...latest.values()].filter(
    (r) =>
      ["failed", "timedOut"].includes(r.status) &&
      !/HTTP\s*429|rate limit|too many requests|blocked by site verification|worker process exited|browserType\.launch/i.test(
        [r.failure, r.reason, ...(r.evidence || [])].join(" "),
      ),
  );
  if (!failed.length) return 0;
  const book = new Excel.Workbook();
  await book.xlsx.readFile(file);
  const register = book.getWorksheet("Defect report");
  if (!register) throw Error("Missing Defect report sheet");
  const related = new Map();
  register.eachRow((row) => {
    for (const id of row.getCell(2).text.match(/TC_\w+_\d{3}/g) || []) {
      const ids = related.get(id) || [];
      ids.push(row.getCell(1).text);
      related.set(id, ids);
    }
  });
  const sheet = reviewSheet(book);
  const index = new Map();
  let next = 0;
  sheet.eachRow((row, i) => {
    if (i === 1) return;
    next = Math.max(
      next,
      Number(row.getCell(1).text.match(/^D(\d+)$/)?.[1] || 0),
    );
    index.set([2, 3, 4].map((n) => row.getCell(n).text).join("|"), row);
  });
  register.eachRow((row) => {
    next = Math.max(
      next,
      Number(row.getCell(1).text.match(/^D(\d+)$/)?.[1] || 0),
    );
  });
  for (const r of failed) {
    const id = r.title.split(" ")[0],
      tc = cases.find((c) => c.id === id);
    if (!tc) throw Error("Unknown case " + id);
    const key = [id, r.environment, r.browser].join("|");
    let row = index.get(key);
    if (!row) {
      row = sheet.addRow(["D" + ++next, id, r.environment, r.browser]);
      row.getCell(13).value = "Pending Review";
      row.height = 140;
      for (let n = 1; n <= headers.length; n++) {
        const c = row.getCell(n);
        c.alignment = { wrapText: true, vertical: "top" };
        if (row.number % 2 === 0)
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFEAF3F8" },
          };
      }
    }
    const detail = redactValues(
      sanitize(r.failure || r.reason || r.status),
    ).trim();
    const actual =
      detail.match(/^\s*Received[^\n]*/im)?.[0].trim() || detail.slice(0, 1200);
    const reason =
      redactValues(sanitize(require("./dashboard").reasonFor(r, tc))) ||
      r.status;
    const image = r.image && path.basename(r.image);
    const shot =
      image && fs.existsSync(path.join("reports/html", image))
        ? { text: "View image", hyperlink: "../reports/html/" + image }
        : null;
    const fields = [
      (related.get(id) || []).join(", "),
      tc.title,
      tc.steps,
      tc.expected,
      actual,
      reason.slice(0, 500),
      shot,
      date.toISOString().slice(0, 19).replace("T", " "),
    ];
    fields.forEach((v, i) => (row.getCell(i + 5).value = v));
    if (shot)
      row.getCell(11).font = { underline: true, color: { argb: "FF13599A" } };
  }
  sheet.autoFilter = "A1:N" + sheet.rowCount;
  // Avoid a partial workbook if Excel has locked the destination.
  const temp = file + "." + process.pid + ".tmp";
  try {
    await book.xlsx.writeFile(temp);
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  return failed.length;
}
module.exports = { updateDefects };
if (require.main === module) {
  const file = "reports/results.json";
  updateDefects(
    JSON.parse(fs.readFileSync(file, "utf8")),
    undefined,
    fs.statSync(file).mtime,
  ).then((n) => console.log("Failure reviews updated:", n));
}
