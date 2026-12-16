# Defect report addendum

New findings from the re-runs on 15 December 2026 (Chromium, public demo). They continue the numbering in [DefectReport.xlsx](DefectReport.xlsx), which ends at D20. D27–D34 come from the conversion of the accounts, login, history and extended specs. Merge these rows into the workbook when it is next edited. Each defect is also marked in the test with `test.fail()` and its ID.

Findings D03 and D16 already exist in the workbook. This run observed them again and the new evidence is recorded below.

| ID | Test case | Module | Summary | Steps to reproduce | Expected | Actual | Severity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D21 | TC_FT_016 | Transfers | Duplicate transfer on double-click | Register, open a second account, enter 100 on Transfer Funds and double-click Transfer. | One $100 transfer. | $200 moved. Source fell from $425.50 to $225.50 and destination rose from $90.00 to $290.00. | Critical | Reported |
| D22 | TC_FT_002, TC_FT_005, TC_FT_006 | Transfers | Empty or non-numeric amount shows an internal error | Submit a transfer with an empty amount, `ABC` or `@#$`. | A validation message. | "Error! An internal error has occurred and has been logged." Balances unchanged. | Medium | Reported |
| D23 | TC_FT_003 | Transfers | Zero amount accepted | Submit a transfer of 0. | Rejection. | "Transfer Complete! $0.00 has been transferred". Balances unchanged. | Medium | Reported |
| D24 | TC_FT_014 | Transfers | Extremely large amount accepted | Submit a transfer of 999999999999. | Rejection without balance corruption. | Accepted. Source fell to −$999,999,999,573.50 and destination rose to $1,000,000,000,089.00. | High | Reported |
| D25 | TC_FT_010 | Transfers | Sub-cent amount accepted, then overview fails | Submit a transfer of 0.001, then open Accounts Overview. | Rejection or documented rounding. | "Transfer Complete! $0.00 has been transferred". Accounts Overview then showed "Error! An internal error has occurred". Seen in two separate runs. | High | Reported |
| D26 | TC_BP_001, TC_E2E_001 | Bill payment | Confirmed bill payment not debited | Register, pay $50 to Electricity Services from the checking account. | Balance falls by $50 and a debit appears. | "Bill Payment Complete" shown, but the overview, the REST balance and the activity page showed no change after 3 s and 10 s. Seen in the smoke run and in one isolated run. | Critical | Reported |
| D27 | TC_ACC_005, TC_ACC_007 | Accounts | Account opened below the minimum balance | Transfer the source balance to $0, then open a savings account (minimum $90). | Refused, balances unchanged. | "Account Opened!" shown. Source fell to −$90.00. Also seen in the full run on 15 Dec (−$100.00 and −$0.01). | High | Reported |
| D28 | TC_ACC_012 | Accounts | Double-click on Open New Account creates two accounts | Double-click Open New Account with sufficient funds. | One new account. | Two accounts created and the source was debited twice. Seen in the full run (balance $100 lower than expected). | High | Reported |
| D29 | TC_AO_013, TC_AO_014, TC_AO_016, TC_AO_018 | History | Date search returns an unusable row | Find transactions by a date or date range that includes a transfer. | The matching transfer, or a clear "no results" message. | A row dated "NaN-NaN-NaN undefined" appeared with an internal error message. The transfer was not listed. Invalid dates (`99-99-yyyy`) were accepted the same way. | High | Reported |
| D30 | TC_AO_015 | History | Reversed date range accepted | Search with an end date before the start date. | Validation message. | The search ran and returned rows. | Medium | Reported |
| D31 | TC_AO_012 | History | Unknown transaction ID shows an internal error | Search for transaction ID 999999999. | "No transactions found" or similar. | "Error! An internal error has occurred and has been logged." | Medium | Reported |
| D32 | TC_LOGIN_002, TC_LOGIN_003 | Login | Wrong username or password shows an internal error | Log in with an unknown username, or with the wrong password for a registered user. | "The username and password could not be verified." | "An internal error has occurred and has been logged." | Medium | Reported |
| D33 | TC_LOGIN_006 | Login | Password is case-insensitive | Register, log out, log in with the password in lowercase. | Login refused. | Login succeeded and Accounts Overview loaded. The overview showed accounts that were not the test customer's, so this needs checking as well. | High | Needs confirmation |
| D34 | TC_AO_010 | History | Transaction date differs between list and detail | Open a transfer from the activity list and compare its date with the list. | Same date in both. | List showed 12-15-2026; detail page showed 12-16-2026. Possibly a server time-zone effect. | Low | Needs confirmation |
| D35 | TC_REG_010 | Registration | Username over 20 characters is refused as "already exists" | Register with a unique username of 21 or more characters (probed with 21, 25, 30, 100 and 256). | Account created, or a clear length message. | "This username already exists." for a unique name. 16 and 20 characters register normally, 21 does not. Whether the customer was created is unclear, because a later login with that name showed accounts that did not look like a new customer's. | Medium | Needs confirmation |

## Additional evidence for existing findings

| ID | Test case | Evidence from this run |
| --- | --- | --- |
| D03 | TC_FT_004 | A −$100 transfer raised the source from $425.50 to $525.50 and cut the destination from $90.00 to −$10.00. |
| D16 | TC_FT_007, TC_FT_011 | $426.50 left the source at −$1.00. $425.51 left it at −$0.01. Policy still to confirm. |

## Notes

- All results are from one browser (Chromium) on the shared public demo, which can change between runs.
- D26 conflicts with D02 in the workbook, where a bill payment did debit the account. The demo's behaviour appears to vary, so repeat it before judging severity.
