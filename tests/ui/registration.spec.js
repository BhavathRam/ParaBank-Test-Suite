const { defineCases, expect } = require("../../utils/test");

// Known product defects (see docs/DefectReport.xlsx). Confirm the rules for
// phone, ZIP and minimum password length before treating these as final.
const KNOWN_DEFECTS = {
  TC_REG_006: "D18: alphanumeric phone number is accepted",
  TC_REG_007: "D18: alphabetic ZIP code is accepted",
  TC_REG_009: "D19: password below the configured minimum is accepted",
};
const caseTest = defineCases(KNOWN_DEFECTS);

// Registers with invalid data and expects an error message.
async function expectRegistrationError(
  registration,
  overrides,
  message,
  confirmation,
) {
  await registration.register(overrides, confirmation);
  await registration.expectError(message, 2500);
}

caseTest("TC_REG_001", ({ bank }) => bank.registration.create());

caseTest("TC_REG_002", async ({ bank }) => {
  const { registration } = bank;
  await registration.go("register");
  await registration.submit();
  await expect(registration.panel.getByText(/is required\.$/i)).toHaveCount(10);
});

caseTest("TC_REG_003", ({ bank }) =>
  expectRegistrationError(bank.registration, { firstName: "" }, /first name/i),
);

caseTest("TC_REG_004", async ({ bank }) => {
  const { registration, login } = bank;
  await registration.create();
  await login.logout();
  await expectRegistrationError(registration, {}, /already/i);
});

caseTest("TC_REG_005", ({ bank }) =>
  expectRegistrationError(bank.registration, {}, /match/i, "Mismatch"),
);

caseTest("TC_REG_006", ({ bank }) =>
  expectRegistrationError(
    bank.registration,
    { phoneNumber: "abc123" },
    /phone/i,
  ),
);

caseTest("TC_REG_007", ({ bank }) =>
  expectRegistrationError(
    bank.registration,
    { "address.zipCode": "ABCDE" },
    /zip/i,
  ),
);

caseTest("TC_REG_008", ({ bank }) =>
  expectRegistrationError(bank.registration, { username: "   " }, /username/i),
);

// Boundary check around the configured minimum (PASSWORD_MIN, default 8):
// one below must be refused, the minimum and one above must be accepted.
caseTest("TC_REG_009", async ({ bank }) => {
  const { registration, login } = bank;
  const min = Number(process.env.PASSWORD_MIN || 8);
  for (const delta of [-1, 0, 1]) {
    await registration.register({
      username: registration.username + (delta + 1),
      password: "A1!" + "x".repeat(min + delta - 3),
    });
    await expect
      .soft(registration.panel)
      .toContainText(
        delta < 0 ? /password.*(short|minimum|length|at least)/i : /welcome/i,
        { timeout: 1500 },
      );
    if (await login.isLoggedIn()) await login.logout();
  }
});

caseTest("TC_REG_010", async ({ bank }) => {
  const { registration } = bank;
  await registration.register({
    username: registration.username + "x".repeat(256),
  });
  await expect(registration.panel).toContainText(
    /welcome|too long|maximum|length/i,
  );
});
