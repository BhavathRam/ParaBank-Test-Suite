# ParaBank Test Suite

This project uses JavaScript and Playwright to test the [ParaBank demo website](https://parabank.parasoft.com/parabank/index.htm). It checks whether customers can register, log in, open accounts, transfer money, pay bills and view their transaction history.

The tests use John Doe as the sample customer. Each new account holder gets a unique username. See the [common test data](README.md#common-test-data) for the address and phone number.

## What do the tests check?

Imagine a customer transfers $10 from checking to savings. The suite checks that transfer in three ways.

| Test type | What the test does |
| --- | --- |
| User interface (UI) | Uses the website like a customer and checks the transfer confirmation. |
| Application programming interface (API) | Asks the bank service directly for both balances and checks that $10 moved between the accounts. |
| Integration | Makes the transfer on the website, then checks that the bank service recorded the same change. |

The suite also checks what happens when a customer enters an invalid amount, transfers the entire available balance or submits the same payment twice.

## Latest test results

On 15 December 2026, **89 of 117 tests passed and 28 failed** on the public demo. The browser tests used Chromium.

| Test type | Total | Passed | Failed | Blocked |
| --- | ---: | ---: | ---: | ---: |
| UI | 97 | 71 | 26 | 0 |
| API | 10 | 8 | 2 | 0 |
| Integration | 10 | 10 | 0 | 0 |
| Total | 117 | 89 | 28 | 0 |

The run resumed after an interruption. Site verification initially blocked three cases during registration. All three passed on the first retry. The table counts each test once.

## What went wrong?

The most serious issue was how ParaBank handled negative amounts.

- **Transfer (TC_API_006).** A transfer of -$1 moved money in the opposite direction. The sender gained $1 and the recipient lost $1.
- **Bill payment (TC_API_008).** A payment of -$2 increased the customer's balance by $2. The website also accepted a negative payment.

Several tests can fail because of the same issue. Some failures also depend on rules that need confirmation, such as whether customers may spend more than their available balance. See the [defect report](docs/DefectReport.xlsx) for the steps to reproduce each finding.

## What do the 10 API tests cover?

| Test ID | Expected behavior | Priority | Result |
| --- | --- | --- | --- |
| TC_API_001 | Check that the account details and account list show the same owner and balance. | Critical | Passed |
| TC_API_002 | Open a savings account and check that it has a new account number. | High | Passed |
| TC_API_003 | Check that the amount taken from the original account equals the opening deposit. | Critical | Passed |
| TC_API_004 | Transfer $10 and check that one balance falls by $10 and the other rises by $10. | Critical | Passed |
| TC_API_005 | Check that the transfer appears once in each account history. | Critical | Passed |
| TC_API_006 | Reject a negative transfer without changing balances or adding a transaction. | Critical | Failed |
| TC_API_007 | Check that the bill receipt shows the correct payee, amount and account, and that the balance falls by the amount paid. | Critical | Passed |
| TC_API_008 | Reject a negative bill payment without changing the balance or adding a transaction. | Critical | Failed |
| TC_API_009 | Find the outgoing transfer and its date in the account history. | Critical | Passed |
| TC_API_010 | Search for $100 transactions and check that every result belongs to the selected account and matches the amount. | Critical | Passed |

## How to try the suite

1. Follow the [installation steps](README.md#installation).
2. Run `npm run test:smoke` for 10 essential checks or `npm test` for all 117 cases. Use a test environment because the suite creates fictional customers and submits transactions.
3. Open `reports/html/index.html` in a browser. Search by test ID to see the steps, result and failure reason. Browser failures include screenshots. API failures show the service response details.

The suite also supports Firefox and WebKit. To use QA or staging, enter the deployment URLs in [environments.json](environments.json). For automated runs, follow the [Jenkins setup guide](Jenkins/Jenkins-setup.MD).

[Find tests by module](docs/TraceabilityMatrix.md) | [View the Excel test register](docs/TestCases.xlsx) | [About the author](Author.md)
