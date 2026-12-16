# Walkthrough

A short guide to explaining this project. It covers what each part does, how one test runs, and why the main choices were made.

## The idea in one minute

The suite tests five ParaBank workflows: registration and login, opening accounts, transfers, bill payments, and account overview and history. Every case has an ID such as `TC_FT_004`. The case list lives in one file, [utils/testData.js](../utils/testData.js). Each case has exactly one test, so a failure always points to one case.

## Where things live

| Folder | Holds | Rule |
| --- | --- | --- |
| `pages/` | Page objects. They know the locators and the actions. | Tests never write selectors. |
| `tests/ui/` | One file per module. Each file lists the cases and their checks. | Tests contain steps and assertions only. |
| `utils/` | Test data, the shared fixture, money helpers. | No test cases here. |
| `docs/` | Strategy, test cases, defect report. | |

## How one test reads

```js
caseTest("TC_FT_001", async ({ bank }) => {
  const { setup, transfer, overview } = bank;
  const { a, b, before } = await setup(true); // new customer with two accounts
  await transfer.send(a, b, "100");           // page object action
  await transfer.success();                   // page object check
  expect(await overview.read()).toEqual({     // exact balances, in cents
    [a]: before[a] - 10000,
    [b]: before[b] + 10000,
  });
});
```

A passing check needs the confirmation message **and** the right balances on the overview page. The message alone is not enough.

## Choices worth explaining

1. **Page Object Model.** If the site changes a field, only one page object changes.
2. **Fresh customer per test.** Tests do not share data, so they can run in any order.
3. **Money in cents.** Whole numbers avoid rounding errors such as 0.1 + 0.2.
4. **Exact expected results.** Each test states one expected outcome, not a loose pattern.
5. **The suite does not know defects in advance.** Each test states the correct behaviour and reports exactly what happened. When the application misbehaves, the test fails, and the failure is recorded as a defect in the defect report. See [DefectReport-Addendum.md](DefectReport-Addendum.md).
6. **One worker and a delay between tests.** The demo site is shared and rate limits heavy use.
7. **Jenkins is the only CI.** The pipeline installs, runs `npm run check`, runs the tests, and publishes the report.

## Findings to mention

- Transfers accept zero, negative and huge amounts (D23, D03, D24).
- Double-clicking Transfer moves the money twice (D21).
- Bill payment shows "complete" but the balance does not change (D26).
- Invalid payee phone numbers and negative bill amounts are accepted (D20, D04).

## Questions to expect

- *Why do some tests fail?* They check correct behaviour and the application does not meet it. Each failure is a finding. Changing the expected result to match the site would hide the bug.
- *Why not retry failing tests?* A retry could submit a payment twice and mask a real defect.
- *What would you add next?* Run all three browsers in Jenkins, and merge D21 to D35 into the defect workbook.
