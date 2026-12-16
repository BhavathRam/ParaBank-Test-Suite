# ParaBank-Test-Suite

## Project Overview

This project uses Playwright and JavaScript to test the [ParaBank demo application](https://parabank.parasoft.com/parabank/index.htm). It checks registration, login, account creation, transfers, bill payments and transaction history.

For example, when a customer transfers $10, the tests check that the source account loses $10, the destination gains $10 and both transactions appear in the account history.

**New to the project?** Follow [Installation](#installation), then run the [10 smoke tests](#running-tests) before trying the full suite.

## Technologies Used

| Tool | What it does |
| --- | --- |
| JavaScript | Defines the test steps and expected results. |
| Node.js and npm | Run JavaScript and install the project packages. |
| Playwright | Controls browsers, sends API requests and checks responses. |
| Jenkins | Runs the selected tests on a build agent and publishes results. |

## Test Coverage

| Type | Cases | Example |
| --- | ---: | --- |
| User interface (UI) | 97 | Open a savings account and check its starting balance in the browser. |
| Application programming interface (API) | 10 | Request account details directly from the service and check the response. |
| Integration | 10 | Pay a bill in the browser and find the matching debit through the API. |
| **Total** | **117** | **Each scenario has a unique test case ID.** |

The suite covers valid inputs, invalid inputs, boundary values and unusual actions such as submitting the same transfer twice. The smoke tests are a selection of these 117 cases.

[Word test cases](docs/TestCases.docx) | [Excel execution snapshot](docs/TestCases.xlsx) | [Find tests by module](docs/TraceabilityMatrix.md) | [Review findings](docs/DefectReport.xlsx) | [Project walkthrough](docs/Walkthrough.md)

## Project Structure

```text
ParaBank-Test-Suite/
|-- pages/                 Browser actions and page elements
|-- tests/
|   |-- ui/                Browser tests
|   |-- api/               Service tests
|   `-- integration/       Tests that compare browser and service results
|-- utils/                 Shared test data, helpers and report generation
|-- docs/                  Test cases, strategy and findings
|-- Jenkins/               Pipeline and setup guide
|-- environments.json      URLs and settings for each environment
|-- playwright.config.js   Browser and test runner settings
`-- package.json           Packages and npm commands
```

The project uses the **Page Object Model (POM)**. For example, [TransferFundsPage](pages/TransferFundsPage.js) defines how to enter a transfer. The [transfer tests](tests/ui/transfer.spec.js) decide which amounts to try and what should happen.

## Prerequisites

- Install [Node.js 24](https://nodejs.org/) with npm.
- Install [Git](https://git-scm.com/downloads) if you plan to clone the repository.
- Make sure your computer can reach the ParaBank demo. Jenkins is optional for local testing.

Open a terminal and check that Node.js and npm are available.

```bash
node --version
npm --version
```

## Installation

### 1. Open the project

If you already have the project, open a terminal in the folder containing `package.json` and skip to step 2. In VS Code, choose **Terminal > New Terminal**.

To download a fresh copy, use a GitHub account with access to the repository.

```bash
git clone https://github.com/BhavathRam/ParaBank-Test-Suite.git
cd ParaBank-Test-Suite
```

### 2. Install the packages and Chromium

```bash
npm ci
npx playwright install chromium
```

For API tests alone, you only need `npm ci`.

### 3. Check the setup

```bash
npm run check
```

This checks the test catalog and framework without contacting ParaBank. Look for **117 unique scenarios** in the output.

## Running Tests

### Start with a smoke test

A smoke test checks a small set of important workflows. This command runs 7 UI, 2 API and 1 integration case.

```bash
npm run test:smoke
```

The browser runs in the background by default. To watch a single browser test, run `npm run test:headed -- -g TC_REG_001`.

**Use a test environment only.** The suite creates accounts and submits transactions. You do not need to supply a personal bank account or password.

### Common test data

Browser and API tests use the same [customer profile](utils/testData.js). Each new customer gets a unique username and a generated password. Validation tests change individual fields when needed.

| Field | Value |
| --- | --- |
| First name | John |
| Last name | Doe |
| Address | 123 Dallas St |
| City | Dallas |
| State | Texas |
| ZIP | 75254 |
| Phone | 2141234567 |

### Choose what to run

| Goal | Command |
| --- | --- |
| Run all 117 cases with the default settings | `npm test` |
| Run only browser tests | `npm run test:ui` |
| Run only API tests | `npm run test:api` |
| Compare browser and API results | `npm run test:integration` |
| Run a single case by ID | `npm test -- -g TC_API_001` |
| Preview the smoke selection without running it | `npm run test:smoke -- --list` |

### Run one module

Module commands select matching cases across test types. For example, `npm run test:transfer` includes matching UI, API and integration cases. Use `npm run test:api:transfer` for the three API transfer cases alone.

| Module | Command |
| --- | --- |
| Registration | `npm run test:registration` |
| Login and logout | `npm run test:login` |
| Account creation | `npm run test:accounts` |
| Fund transfers | `npm run test:transfer` |
| Bill payments | `npm run test:billpay` |
| Account overview | `npm run test:overview` |
| Transaction history | `npm run test:history` |
| API transaction searches | `npm run test:api:transactions` |
| End-to-end workflow | `npm run test:e2e` |
| Additional risk checks | `npm run test:extended` |

### Try another browser

Install the other two browser engines once.

```bash
npx playwright install firefox webkit
```

Run `npm run test:firefox` or `npm run test:webkit` to switch browsers. Each command also runs the API tests once.

To run the complete browser matrix, use `npm run test:all-browsers`. This gives 331 executions because the 107 browser-based cases run in three browsers and the 10 API cases run once.

### Retry selected cases

The suite automatically retries blocked cases up to twice, with a 60-second cooldown by default. It does not automatically retry failed business checks.

| Goal | Command |
| --- | --- |
| Retry cases still blocked | `npm run test:blocked` |
| Manually rerun failed cases once | `npm run test:failed` |

Use the same environment and URLs as the original run. These commands update the existing report and preserve unrelated results. The overall run can still show failures even when every selected retry passes.

## Environment Configuration

All three profiles are in [environments.json](environments.json).

| Environment | Setup | Command |
| --- | --- | --- |
| Demo | Ready to use. This is the default. | `npm run test:demo` |
| QA | Set the QA application and API URLs first. | `npm run test:qa` |
| Staging | Set the staging application and API URLs first. | `npm run test:staging` |

The `baseURL` points to the application root ending in `/parabank/`. The `apiBaseURL` points to the REST service root ending in `/parabank/services/bank/`.

To run only the API tests against a configured QA deployment, use the following command.

```bash
npx cross-env TEST_ENV=qa npm run test:api
```

You can also set `BASE_URL` and `API_BASE_URL` for a single run. These settings override the JSON file. Keep private deployment details out of Git.

On the public demo, keep `workers` at 1 so tests run one at a time. The default `testDelay` and `requestDelay` are both 3,000 milliseconds. The service may temporarily limit requests during busy periods.

## Contributing

- Read [AGENTS.md](AGENTS.md) for the naming, locator and assertion rules.
- Before opening a change, run `npm run check` and `npx prettier --check` on the files you changed.
- After npm test runs and retries, open **Failure review** in [DefectReport.xlsx](docs/DefectReport.xlsx). Each case, environment and browser has one review ID. Related defects point to historical findings for the same case. Confirm the cause before treating a failure as a defect.
- Repeat failures refresh evidence and retain your status and comments. Passing reruns leave earlier reviews open for manual resolution. Skips, blocked requests, rate limits and worker exits are excluded. Screenshot links need the matching reports/html folder alongside docs.
- Close Excel before execution. To retry a workbook update from saved results, run `node utils/defects.js`. Jenkins archives the workbook with the reports. A clean workspace starts from the checked-in workbook.
- Jenkins is the only CI system for this project. See [Jenkins/Jenkins-setup.MD](Jenkins/Jenkins-setup.MD).

## Test Reports and Screenshots

After a run, open **`reports/html/index.html`** in a browser. This report includes the latest retry results. Use the filters to choose a browser, test type or status, or search for a case ID.

| Status | What it means |
| --- | --- |
| PASS | The checks succeeded. The Retries column shows whether another attempt was needed. |
| FAIL | A check failed. Read the Reason column and compare it with the test steps. |
| BLOCKED | Site verification or a request limit prevented the test from finishing. |
| SKIPPED | The test did not run. |

Click a failure screenshot to enlarge it. API failures show HTTP response details because there is no browser screen to capture.

- To share the report with screenshots, copy the entire `reports/html/` folder.
- To open the consolidated report in your browser, use `npm run report`.
- For the consolidated JUnit results used by Jenkins, see `reports/junit/results.xml`.

## Jenkins Integration

1. Prepare a Jenkins agent with Git, Node.js 24 and npm.
2. Create a **Pipeline** job and choose **Pipeline script from SCM**.
3. Select **Git**, enter the repository URL, add credentials if needed and select the branch.
4. Set **Script Path** to `Jenkins/Jenkinsfile` and save the job.
5. Start a build. The default selection runs the smoke tests on Chromium and includes the API smoke cases.

Jenkins publishes the HTML and JUnit results. A build succeeds when all cases pass. Unresolved blocks or skips make it unstable. A test failure or execution error fails the build.

See the [Jenkins setup guide](Jenkins/Jenkins-setup.MD) for required plugins and build options.

## Author

**Bhavath Ram Cherukuri**

[Email](mailto:cherukuribhavathram@gmail.com) | [LinkedIn](https://www.linkedin.com/in/bhavath-cherukuri) | [GitHub](https://github.com/BhavathRam)
