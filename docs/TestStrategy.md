# ParaBank test strategy

Browser tests use page objects. API cases use a fresh HTTP request context and form registration. Integration cases reuse the browser session for service checks. Every scenario that changes accounts uses fictional data. Never point these tests at real financial accounts. There is no database reset or shared customer cleanup.

## Customer data

The UI and API use a fresh copy of the same [customer profile](../utils/testData.js) for each test. John Doe lives at 123 Dallas St, Dallas, Texas 75254. The test phone number is 2141234567. Each new registration uses a unique username and generated password. Integration tests check the registered name against the API response. Negative cases override individual fields.

## Risks and checks

| Risk | Evidence |
| --- | --- |
| Duplicate account creation, payments or transfers | Check account counts, amounts, history and balances after rapid clicks or refresh |
| Precision loss or incorrect debit | Parse displayed currency into integer cents and reconcile balances |
| Selection of the wrong account | Compare source, destination and untouched accounts |
| Incorrect activity results | Compare displayed transaction IDs, dates, debit or credit columns and amounts |
| Stale access after logout | Return to the previous page and verify that access requires authentication |
| Input validation gaps | Submit missing, malformed, zero, negative and out-of-range data |

## Preconditions and assumptions

- The demo must allow registration, provide a funded checking account and expose standard English labels with US dates and dollars. Funding may vary between runs. Boundary tests use the opening amount displayed on the form and the actual balance after setup.
- The tests assume no overdraft, reserve or transaction fee, two decimal places and a one-cent minimum. The self-transfer case permits either rejection or an unchanged net balance. The whitespace case expects trimming.
- The configured password boundary defaults to eight characters. The long username probe uses over 256 characters. Numeric US ZIP and telephone validation are proposed requirements. Confirm these rules before classifying discrepancies as product defects.
- The online demo can change while a suite is running. A security challenge, outage, or reset during setup prevents assessment of downstream behaviour. Review the screenshot and last completed action before filing a product defect. Do not automatically retry payment submissions.
- API negative checks assume a client error (HTTP 4xx) with no ledger changes. The demo may allow overdrafts or return HTTP 500 for invalid inputs. Confirm the contract before assigning severity.
- Each scenario is tagged for regression. Smoke covers registration, login, account opening, transfer, bill payment, overview and the full workflow including transaction search. Use one worker for the shared demo.
- Treat an unexpected failure as a failed check even when investigating a known issue. Preserve the case ID, run time, browser, expected and actual outcome, screenshot, and log. Repeat in an isolated account when appropriate. A failed assertion alone does not establish a product defect.

## Reading the assessment results

The [defect report](DefectReport.xlsx) lists related cases together. A failed test can share a cause with other failures. The [test register](TestCases.xlsx) reflects the latest result per case after retries. Earlier observations remain in the defect report for comparison.

### Policy questions

Confirm whether overdrafts are permitted. In TC_ACC_007 the funding account had $99.99 against a $100 opening requirement. Creating a new account succeeded and left −$0.01. TC_ACC_005 funded a $100 account from $0, leaving −$100. TC_BP_012 processed $516.50 against $515.50 available, leaving −$1. TC_FT_007 and TC_FT_011 overdrew their sources by $1 and $0.01. If the product permits overdrafts, confirm the limit and revise the expected results accordingly.

TC_REG_009 accepted a seven-character password. The suite uses eight as an adjustable assumption. Registration also accepted ABCDE as a ZIP code. The demo accepted alphanumeric registration and payee telephone numbers. The invalid payee phone submission deducted $50. Confirm the allowed format and whether the field is validated before treating TC_REG_006 and TC_BP_005 as confirmed defects.

### Test environment

The opening deposit displayed during exploration was $20 and later changed to $100. The tests read this requirement for each setup. The site occasionally showed a security verification page after registration. A blocked setup does not establish a product failure. A fresh run uses a different fictional account.

### Earlier cross-browser smoke checks

Firefox passed five of seven and WebKit passed six of seven. The site returned HTTP 403 and showed a security verification page during registration for Firefox TC_BP_001 and TC_E2E_001 and WebKit TC_REG_001. Playwright counted the three interruptions as failures. They do not establish defects in the target workflows. The remaining eleven smoke checks passed.
