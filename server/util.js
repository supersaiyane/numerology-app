export function digitsOf(str) {
  return String(str).replace(/\D/g, "").split("").map(Number);
}

export function digitalRootFromDigits(digs) {
  let s = digs.reduce((a, b) => a + b, 0);
  while (s > 9) {
    s = String(s).split("").reduce((a, b) => a + Number(b), 0);
  }
  return s === 0 ? 0 : s;
}

export function lifePathFromDOB(dobISO) {
  // dobISO = "YYYY-MM-DD"
  const digs = digitsOf(dobISO);
  return digitalRootFromDigits(digs);
}

export function birthDayNumber(dobISO) {
  const d = new Date(dobISO);
  if (isNaN(d.getTime())) return null;
  const day = d.getDate();
  return digitalRootFromDigits(digitsOf(day));
}

export function splitPhone(num) {
  const s = String(num).replace(/\D/g, "");
  const prefix = s.slice(0, 2);
  const middle = s.slice(2, -2);
  const suffix = s.slice(-2);
  return { prefix, middle, suffix, raw: s };
}
