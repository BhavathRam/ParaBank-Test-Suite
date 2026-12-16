const { sanitize, redactValues } = require("./sanitizer");
const fs = require("node:fs"),
  path = require("node:path"),
  winston = require("winston");
const dashboard = require("./dashboard");
const environment = require("./environment")();
const batch = process.env.RECOVERY_BATCH;
class Summary {
  rows = [];
  onBegin() {
    for (const folder of ["reports/html", "logs/test-logs"])
      fs.mkdirSync(folder, { recursive: true });
    if (!batch) {
      fs.writeFileSync("logs/progress.jsonl", "");
      for (const name of ["execution", "error"])
        fs.writeFileSync("logs/" + name + ".log", "");
    }
    this.logger = winston.createLogger({
      level: require("./environment")().logLevel,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(
          (i) => i.timestamp + " " + i.level + " " + i.message,
        ),
      ),
      transports: [
        new winston.transports.File({ filename: "logs/execution.log" }),
        new winston.transports.File({
          filename: "logs/error.log",
          level: "error",
        }),
      ],
    });
  }
  onTestBegin(t, r) {
    r.label =
      t.parent.project().name +
      "-" +
      t.title.split(" ")[0] +
      "-" +
      (batch || r.retry);
    r.lines = [];
    this.record(r, "Start " + sanitize(t.title));
  }
  record(r, msg, level = "info") {
    r.lines.push(new Date().toISOString() + " " + level + " " + msg);
    this.logger.log(level, r.label + " " + msg);
  }
  onStepEnd(t, r, s) {
    if (["pw:api", "expect", "test.step"].includes(s.category)) {
      const operation = s.title.match(/^[\w.()]+/)?.[0] || s.category;
      this.record(
        r,
        operation + " " + s.duration + "ms",
        s.error ? "error" : "debug",
      );
    }
  }
  onTestEnd(t, r) {
    if (!r.lines) this.onTestBegin(t, r);
    for (const a of r.annotations || [])
      if (a.type === "action") this.record(r, sanitize(a.description));
    const failure = sanitize(r.errors.map((e) => e.message || "").join("\n"));
    this.record(
      r,
      r.status + " " + failure,
      r.status === "passed"
        ? "info"
        : r.status === "skipped"
          ? "warn"
          : "error",
    );
    const file = r.label + ".log";
    fs.writeFileSync("logs/test-logs/" + file, r.lines.join("\n"));
    r.attachments.push({
      name: "Execution log",
      path: path.resolve("logs/test-logs/" + file),
      contentType: "text/plain",
    });
    const img = r.attachments.find((a) => a.contentType === "image/png");
    if (img)
      fs.writeFileSync(
        "reports/html/" + r.label + ".png",
        img.body || fs.readFileSync(img.path),
      );
    const id = t.title.split(" ")[0];
    const kind = id.startsWith("TC_API_")
      ? "API"
      : id.startsWith("TC_INT_")
        ? "Integration"
        : "UI";
    const evidence = (r.annotations || [])
      .filter((a) => a.type === "action" && a.description.includes("HTTP "))
      .map((a) => sanitize(a.description));
    const limited = r.lines.some(
      (l) => l.includes("Blocked by rate limit") || l.includes("HTTP 429"),
    );
    const challenge = r.lines.some((l) =>
      l.includes("Blocked by site verification"),
    );
    this.rows.push({
      kind,
      environment: environment.name,
      evidence,
      reason: limited
        ? "The service limited requests (HTTP 429)."
        : challenge
          ? "Site verification blocked registration."
          : undefined,
      title: t.title,
      browser: t.parent.project().name,
      module:
        t.tags.find((tag) => tag.startsWith("@module_"))?.slice(8) || kind,
      status:
        r.status !== "passed" && (limited || challenge) ? "blocked" : r.status,
      duration: r.duration,
      retry: r.retry,
      failure,
      file,
      image: img ? r.label + ".png" : "",
    });
    fs.appendFileSync(
      "logs/progress.jsonl",
      JSON.stringify(this.rows.at(-1)) + "\n",
    );
  }
  onExit() {
    const xml = "reports/junit/results.xml";
    if (!batch && fs.existsSync(xml)) {
      fs.writeFileSync(xml, redactValues(fs.readFileSync(xml, "utf8")));
    }
  }
  async onEnd() {
    const rows = this.rows;
    if (batch) {
      fs.writeFileSync("logs/" + batch + ".json", JSON.stringify(rows));
      await new Promise((resolve) => this.logger.once("finish", resolve).end());
      return;
    }
    fs.writeFileSync("reports/results.json", JSON.stringify(rows, null, 2));
    fs.writeFileSync("reports/html/index.html", dashboard(rows));
    await new Promise((resolve) => this.logger.once("finish", resolve).end());
  }
}
module.exports = Summary;
