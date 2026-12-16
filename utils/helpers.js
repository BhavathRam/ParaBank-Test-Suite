function cents(value) {
  const match = value
    .replace(/[$,\s]/g, "")
    .match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw Error("Invalid monetary value: " + value);
  return (
    (match[1] ? -1 : 1) *
    (Number(match[2]) * 100 + Number((match[3] || "").padEnd(2, "0")))
  );
}
module.exports = { cents, dollars: (n) => (n / 100).toFixed(2) };
