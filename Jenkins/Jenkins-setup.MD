# ParaBank-Test-Suite on Jenkins

The [Jenkinsfile](Jenkinsfile) contains the executable Declarative Pipeline. This guide covers the controller, build agent, test parameters and reports.

## Prepare an agent

1. Install the Pipeline, Git, JUnit and HTML Publisher plugins on the Jenkins controller.
2. Use a dedicated Windows or Linux agent with Git, Node.js 24 and npm available to the Jenkins service account. The pipeline uses `agent any`. On a mixed fleet, select a suitable agent label in the Jenkinsfile.
3. Give the agent access to the repository, npm registry, Playwright browser downloads and the selected test deployment. On Linux, have an administrator install the browser system dependencies once from a checked-out project with `npm ci` followed by `npx playwright install-deps chromium firefox webkit`. The pipeline installs the selected browsers under the build account.
4. Use an isolated Jenkins workspace. Each build clears only the generated `reports` and `logs` folders before installing packages.

## Create the job

1. Commit the project including the Jenkinsfile, package lock, utilities and environments.json to the Git repository Jenkins will read.
2. In Jenkins, choose **New Item**, enter **ParaBank-Test-Suite**, select **Pipeline** and save.
3. Under **Pipeline**, select **Pipeline script from SCM**, choose **Git** and set the repository URL, credentials if needed, and the branch containing this project.
4. Set **Script Path** to `Jenkins/Jenkinsfile` and save. Keep the project at the repository root.
5. Select **Build Now** for the initial Chromium smoke run. Subsequent builds expose **Build with Parameters**. To run automatically on repository changes, configure an SCM webhook or polling in Jenkins.

## Choose the execution scope

| Parameter | Default | Options |
| --- | --- | --- |
| TEST_ENV | demo | demo, qa, staging |
| TEST_TYPE | all | all, ui, api, integration |
| HEADLESS | true | true or false |
| BROWSER | chromium | chromium, firefox, webkit, all |
| SUITE | smoke | smoke, regression, registration, login, accounts, transfer, billpay, overview, history, e2e, extended, transactions |
| WORKERS | 1 | 1 to 4 |
| LOG_LEVEL | info | info, debug, warn, error |

Use **regression** with **chromium** for all 117 scenarios or **all** for 331 browser and API executions. The default smoke selection runs 10 cases. API-only builds skip browser installation. Select a module that exists in the chosen layer. Keep one worker on the shared demo. Each run creates fictional accounts and may submit demo transactions.

The demo targets https://parabank.parasoft.com/parabank/. For QA or staging, configure the agent environment variables `PARABANK_QA_URL` or `PARABANK_STAGING_URL` with the full application root ending in `/parabank/`. Set PARABANK_QA_API_URL or PARABANK_STAGING_API_URL for a separate service root. The launcher stops if the selected URL is missing. Use only test deployments and keep credentials out of URLs.

## Verify and review

Run the following from the project root to check discovery without performing transactions.

```sh
npm ci
npm run check
node utils/run.js test --list
npx cross-env BROWSER=all SUITE=regression node utils/run.js test --list
```

The pipeline runs headless and prevents concurrent builds. It retains builds for seven days and times out after two hours. Only blocked cases receive automatic retries. A failure takes precedence over blocked cases. Jenkins marks incomplete runs UNSTABLE, failed assertions or runner errors FAILURE, and fully passing runs SUCCESS.

- Open **Test Result** for JUnit results and **ParaBank-Test-Suite** for the custom HTML report.
- Download **Artifacts** for the HTML dashboard, screenshots, JSON, XML and separate logs. Extract the files before opening `reports/html/index.html`. If Jenkins restricts interactive HTML, use the downloaded copy.
- If setup fails, check **Console Output** for the missing prerequisite. Site verification may block public demo registration. Review the screenshot and log before treating a blocked setup as a product failure.