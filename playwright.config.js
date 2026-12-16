const { defineConfig, devices } = require("@playwright/test");
const cfg = require("./utils/environment")();
module.exports = defineConfig({
  testDir: "./tests",
  timeout:
    90000 +
    16 * cfg.requestDelay +
    cfg.maxRateLimitRetries * (cfg.rateLimitDelay + cfg.apiTimeout),
  expect: { timeout: 10000 },
  workers: cfg.workers,
  retries: cfg.retries,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: cfg.baseURL,
    headless: cfg.headless,
    actionTimeout: 12000,
    navigationTimeout: 25000,
    trace: "retain-on-failure",
    video: "off",
    screenshot: "off",
  },
  projects: [
    { name: "api", testMatch: "**/api/*.spec.js" },
    ...["chromium", "firefox", "webkit"].map((name, i) => ({
      name,
      testIgnore: "**/api/*.spec.js",
      use: {
        ...devices[["Desktop Chrome", "Desktop Firefox", "Desktop Safari"][i]],
      },
    })),
  ],
  reporter: process.env.RECOVERY_BATCH
    ? [["./utils/summary.js"], ["list"]]
    : [
        ["./utils/summary.js"],
        ["list"],
        ["junit", { outputFile: "reports/junit/results.xml" }],
      ],
});
