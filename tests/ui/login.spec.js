const { scenario, expect } = require("../../utils/test");
for (let n = 1; n <= 8; n++)
  scenario(
    "LOGIN",
    n,
    async ({ registration, login, home, page, overview }) => {
      if ([2, 4, 5].includes(n)) await home.open();
      else {
        await registration.create();
        await overview.read();
        await login.logout();
      }
      if (n === 5)
        return expect(login.field("password")).toHaveAttribute(
          "type",
          "password",
        );
      if (n === 7) return expect(login.field("username")).toBeVisible();
      if (n === 8) {
        await page.goBack();
        await page.reload();
        await expect(page.locator("#accountTable")).toHaveCount(0);
        return expect(login.field("username")).toBeVisible();
      }
      await login.login(
        n === 4 ? "" : registration.username,
        n === 4
          ? ""
          : n === 3
            ? "WrongValue"
            : n === 6
              ? registration.password.toLowerCase()
              : registration.password,
      );
      if (n === 1)
        return expect(login.panel).toContainText("Accounts Overview");
      await expect(login.panel.locator(".error")).toContainText(
        /verified|enter|invalid|incorrect/i,
      );
      await expect(login.field("username")).toBeVisible();
    },
  );
