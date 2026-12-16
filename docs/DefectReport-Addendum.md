# Defect report addendum

New findings from the transfer re-run on 15 December 2026 (Chromium, public demo). They continue the numbering in [DefectReport.xlsx](DefectReport.xlsx), which ends at D20. Merge these rows into the workbook when it is next edited. Each defect is also marked in the test with `test.fail()` and its ID.

Findings D03 and D16 already exist in the workbook. This run observed them again and the new evidence is recorded below.

| ID | Test case | Module | Summary | Steps to reproduce | Expected | Actual | Severity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D21 | TC_FT_016 | Transfers | Duplicate transfer on double-click | Register, open a second account, enter 100 on Transfer Funds and double-click Transfer. | One $100 transfer. | $200 moved. Source fell from $425.50 to $225.50 and destination rose from $90.00 to $290.00. | Critical | Reported |
| D22 | TC_FT_002, TC_FT_005, TC_FT_006 | Transfers | Empty or non-numeric amount shows an internal error | Submit a transfer with an empty amount, `ABC` or `@#$`. | A validation message. | "Error! An internal error has occurred and has been logged." Balances unchanged. | Medium | Reported |
| D23 | TC_FT_003 | Transfers | Zero amount accepted | Submit a transfer of 0. | Rejection. | "Transfer Complete! $0.00 has been transferred". Balances unchanged. | Medium | Reported |
| D24 | TC_FT_014 | Transfers | Extremely large amount accepted | Submit a transfer of 999999999999. | Rejection without balance corruption. | Accepted. Source fell to −$999,999,999,573.50 and destination rose to $1,000,000,000,089.00. | High | Reported |
| D25 | TC_FT_010 | Transfers | Sub-cent amount accepted, then overview fails | Submit a transfer of 0.001, then open Accounts Overview. | Rejection or documented rounding. | "Transfer Complete! $0.00 has been transferred". Accounts Overview then showed "Error! An internal error has occurred". Seen in two separate runs. | High | Reported |
| D26 | TC_BP_001, TC_E2E_001 | Bill payment | Confirmed bill payment not debited | Register, pay $50 to Electricity Services from the checking account. | Balance falls by $50 and a debit appears. | "Bill Payment Complete" shown, but the overview, the REST balance and the activity page showed no change after 3 s and 10 s. Seen in the smoke run and in one isolated run. | Critical | Reported |

## Additional evidence for existing findings

| ID | Test case | Evidence from this run |
| --- | --- | --- |
| D03 | TC_FT_004 | A −$100 transfer raised the source from $425.50 to $525.50 and cut the destination from $90.00 to −$10.00. |
| D16 | TC_FT_007, TC_FT_011 | $426.50 left the source at −$1.00. $425.51 left it at −$0.01. Policy still to confirm. |

## Notes

- All results are from one browser (Chromium) on the shared public demo, which can change between runs.
- D26 conflicts with D02 in the workbook, where a bill payment did debit the account. The demo's behaviour appears to vary, so repeat it before judging severity.
