// Keep Playwright's diagnostics, excluding form values and credential-bearing lines.
function sanitize(message) {
  return String(message)
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .map((line) =>
      /password|repeatedPassword|ssn|fill\b|typing|filling|pressSequentially|cookie|authorization|bearer|token|Qa!|A1!|WrongValue|Mismatch|123456789/i.test(
        line,
      )
        ? "[REDACTED]"
        : line,
    )
    .join("\n");
}
// Cover generated credentials, boundary samples and the fictional SSN in source frames.
function redactValues(value) {
  return String(value).replace(
    /Qa![0-9a-f-]*|A1!x*|WrongValue|Mismatch|123456789|Test@\d+/gi,
    "[REDACTED]",
  );
}
module.exports = { sanitize, redactValues };
