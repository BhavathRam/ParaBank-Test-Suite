const { scenario, expect } = require("../../utils/test");
const changes = {
  3: { firstName: "" },
  5: {},
  6: { phoneNumber: "abc123" },
  7: { "address.zipCode": "ABCDE" },
  8: { username: "   " },
};
for (let n = 1; n <= 10; n++)
  scenario("REG", n, async ({ registration, login, page }) => {
    if (n === 1) return registration.create();
    if (n === 2) {
      await registration.go("register");
      await registration.submit();
      await expect(registration.panel.getByText(/is required\.$/i)).toHaveCount(
        10,
      );
      return;
    }
    if (n === 4) {
      await registration.create();
      await login.logout();
    }
    if (n === 9) {
      const min = Number(process.env.PASSWORD_MIN || 8);
      for (const d of [-1, 0, 1]) {
        await registration.register({
          username: registration.username + (d + 1),
          password: "A1!" + "x".repeat(min + d - 3),
        });
        await expect
          .soft(registration.panel)
          .toContainText(
            d < 0 ? /password.*(short|minimum|length|at least)/i : /welcome/i,
            { timeout: 1500 },
          );
        if (await page.getByText("Log Out").isVisible()) await login.logout();
      }
      return;
    }
    if (n === 10) {
      await registration.register({
        username: registration.username + "x".repeat(256),
      });
      await expect(registration.panel).toContainText(
        /welcome|too long|maximum|length/i,
      );
      return;
    }
    await registration.register(changes[n], n === 5 ? "Mismatch" : undefined);
    await expect(registration.panel.locator(".error").first()).toContainText(
      {
        3: /first name/i,
        4: /already/i,
        5: /match/i,
        6: /phone/i,
        7: /zip/i,
        8: /username/i,
      }[n],
      { timeout: 2500 },
    );
  });
