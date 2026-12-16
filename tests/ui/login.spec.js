const { defineCases } = require("../../utils/test");

// D32: a wrong username or password shows an internal error page instead of a
// credential message. The expectation below is the correct behaviour.
const caseTest = defineCases({
  TC_LOGIN_002:
    "D32: invalid username shows an internal error instead of a credential message",
  TC_LOGIN_006:
    "D33: password is case-insensitive; a lowercase password logs in",
  TC_LOGIN_003:
    "D32: incorrect password shows an internal error instead of a credential message",
});

// Registers a customer, confirms the account exists, then signs out.
async function registeredAndLoggedOut({ registration, overview, login }) {
  await registration.create();
  await overview.read();
  await login.logout();
}

// Logs in and expects the application to refuse and stay on the login form.
async function expectLoginRefused({ login }, username, password) {
  await login.login(username, password);
  await login.expectError(/verified|enter|invalid|incorrect/i);
  await login.expectLoginFormVisible();
}

caseTest("TC_LOGIN_001", async ({ bank }) => {
  const { registration, login } = bank;
  await registeredAndLoggedOut(bank);
  await login.login(registration.username, registration.password);
  await login.expectLoggedIn();
});

caseTest("TC_LOGIN_002", async ({ bank }) => {
  await bank.home.open();
  await expectLoginRefused(
    bank,
    bank.registration.username,
    bank.registration.password,
  );
});

caseTest("TC_LOGIN_003", async ({ bank }) => {
  await registeredAndLoggedOut(bank);
  await expectLoginRefused(bank, bank.registration.username, "WrongValue");
});

caseTest("TC_LOGIN_004", async ({ bank }) => {
  await bank.home.open();
  await expectLoginRefused(bank, "", "");
});

caseTest("TC_LOGIN_005", async ({ bank }) => {
  await bank.home.open();
  await bank.login.expectPasswordMasked();
});

caseTest("TC_LOGIN_006", async ({ bank }) => {
  await registeredAndLoggedOut(bank);
  await expectLoginRefused(
    bank,
    bank.registration.username,
    bank.registration.password.toLowerCase(),
  );
});

caseTest("TC_LOGIN_007", async ({ bank }) => {
  await registeredAndLoggedOut(bank);
  await bank.login.expectLoginFormVisible();
});

caseTest("TC_LOGIN_008", async ({ bank }) => {
  await registeredAndLoggedOut(bank);
  await bank.login.expectNoAccountDataAfterBack();
});
