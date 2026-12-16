# Coverage map

The [catalog](../utils/testData.js) supplies case IDs, steps and expected results for the dashboard. The [register](TestCases.xlsx) records an execution snapshot. API numbers are sequential across REST modules.

| Layer | IDs | Count | Specification |
| --- | --- | ---: | --- |
| UI | TC_REG_001-010 | 10 | [Registration](../tests/ui/registration.spec.js) |
| UI | TC_LOGIN_001-008 | 8 | [Login and logout](../tests/ui/login.spec.js) |
| UI | TC_ACC_001-012 | 12 | [Accounts](../tests/ui/accounts.spec.js) |
| UI | TC_FT_001-018 | 18 | [Transfers](../tests/ui/transfer.spec.js) |
| UI | TC_BP_001-018 | 18 | [Bill payments](../tests/ui/billpay.spec.js) |
| UI | TC_AO_001-004 and 019-020 | 6 | [Overview](../tests/ui/overview.spec.js) |
| UI | TC_AO_005-018 | 14 | [Transaction history](../tests/ui/history.spec.js) |
| UI | TC_E2E_001 | 1 | [End-to-end](../tests/ui/e2e.spec.js) |
| UI | TC_EXT_001-010 | 10 | [Additional risks](../tests/ui/extended.spec.js) |
| API | TC_API_001-003 | 3 | [Account retrieval, savings creation and funding](../tests/api/parabank-api.spec.js) |
| API | TC_API_004-006 | 3 | [Transfers and paired postings](../tests/api/parabank-api.spec.js) |
| API | TC_API_007-008 | 2 | [Bill receipts and negative payments](../tests/api/parabank-api.spec.js) |
| API | TC_API_009-010 | 2 | [History and amount search](../tests/api/parabank-api.spec.js) |
| Integration | TC_INT_001-010 | 10 | [UI and REST](../tests/integration/uiApi.spec.js) |

Browser modules use the tags registration, login, accounts, transfer, billpay, overview, history, e2e and extended. REST cases use accounts, transfer, billpay and transactions. The integration checks share the applicable browser module tags. Use `--list` to see the selection before executing.
