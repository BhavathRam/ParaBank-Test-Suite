const { spawnSync } = require("node:child_process");
const cfg = require("./environment")();
const [mode, ...extra] = process.argv.slice(2);
if (mode === "report") {
  const report = require("node:path").resolve("reports/html/index.html");
  if (!require("node:fs").existsSync(report))
    throw Error("Run tests first to create the report.");
  const opener = { win32: "explorer.exe", darwin: "open", linux: "xdg-open" }[
    process.platform
  ];
  console.log(report);
  if (opener) {
    const opened = spawnSync(opener, [report], { windowsHide: true });
    if (opened.error) console.warn("Open the file above in your browser.");
  }
  process.exit(0);
}
const type = process.env.TEST_TYPE || "all";
const suite = process.env.SUITE || "regression";
const browser = process.env.BROWSER || cfg.browser;
const browsers = ["chromium", "firefox", "webkit"];
const modules = [
  "registration",
  "login",
  "accounts",
  "transfer",
  "billpay",
  "overview",
  "history",
  "e2e",
  "extended",

  "transactions",
];
if (
  !["ui", "integration", "api", "all"].includes(type) ||
  ![...browsers, "all"].includes(browser) ||
  !["regression", "smoke", ...modules].includes(suite)
)
  throw Error("Unknown test type, suite or browser");
const selected = browser === "all" ? browsers : [browser];
let args = [];
if (["blocked", "failed"].includes(mode)) {
  args = [];
} else if (mode === "install") {
  if (type === "api") process.exit(0);
  args = ["install", ...selected];
} else if (mode === "test") {
  args = ["test"];
  if (type !== "all") args.push("tests/" + type + "/");
  if (suite === "smoke") args.push("--grep", "@smoke");
  else if (suite !== "regression")
    args.push("--grep", "@module_" + suite + "\\b");
  if (!extra.some((s) => s.startsWith("--project"))) {
    if (type === "api" || type === "all") args.push("--project=api");
    if (type !== "api") args.push(...selected.map((s) => "--project=" + s));
  }
  args.push(...extra);
  if (extra.includes("--list")) args.push("--reporter=line");
} else throw Error("Choose install or test");
function launch(options, batch) {
  const r = spawnSync(
    process.execPath,
    [require.resolve("@playwright/test/cli"), ...options],
    {
      stdio: "inherit",
      env: { ...process.env, RECOVERY_BATCH: batch || "" },
    },
  );
  if (r.error) throw r.error;
  if (r.signal || r.status == null) throw Error("Playwright stopped early");
  return r.status;
}
if (mode === "install" || extra.includes("--list"))
  process.exitCode = launch(args);
else
  require("./recovery")
    .run(mode, args, launch)
    .then((code) => {
      process.exitCode = code;
    });
