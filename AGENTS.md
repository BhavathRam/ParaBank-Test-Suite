# Conventions for this repository

Rules for anyone (human or AI assistant) changing this test suite.

## Structure

- `pages/` owns every locator and page action. Tests never use raw selectors.
- `tests/` holds only test steps and assertions.
- `utils/` holds shared helpers. Do not put page logic or test cases here.

## Tests

- One `test()` per catalog case. The title starts with the case ID, for example `TC_FT_001 Verify transfer with valid amount`. Take the title and tags from `caseInfo()`, not from a hand-typed string.
- Assert exact outcomes. Do not use broad regexes that accept several outcomes, unless the case explicitly allows more than one (for example, self-transfer in TC_FT_012).
- The suite does not know defects in advance. A test states the correct behaviour and fails when the application does not meet it. Record each defect in `docs/DefectReport.xlsx`. Do not mark tests as expected failures (no `test.fail()`), and do not delete failing cases to get a green build.
- No `waitForTimeout`. Use web-first assertions (`expect(locator).toHaveText(...)`). There is no linter, so review for this by hand.
- Test data comes from `utils/testData.js`. Never use real customer or account data. The demo is shared: do not add cleanup that deletes data.

## Before you open a change

1. `npm run check` passes (offline).
2. `npx prettier --check <files>` passes.
3. Run the affected module against the demo once, for example `npm run test:transfer`, and say in the PR which cases you ran.

## Things not to do

- Do not add a second CI system. Jenkins (`Jenkins/Jenkinsfile`) is the only CI.
- Do not commit `.env`, reports, logs or `node_modules`.
- Do not change expected results to match observed behaviour without recording the finding in `docs/DefectReport.xlsx`.
