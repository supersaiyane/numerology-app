import { digitsOf, digitalRootFromDigits } from "./util.js";

/**
 * Score components (must match your Excel logic):
 * Root 40, Suffix 30, Prefix 15, Middle 15 = 100
 */
export function scoreNumber(n, rules) {
  const s = String(n);
  const digs = digitsOf(s);
  const root = digitalRootFromDigits(digs);

  const prefix = s.slice(0, 2);
  const suffix = s.slice(-2);
  const middle = s.slice(2, -2);

  const inList = (listCsv, val) => listCsv.split(",").includes(val);

  // Prefix score
  let prefixScore = 9;
  if (inList(rules.preferred_prefixes, prefix)) prefixScore = 15;
  else if (inList(rules.neutral_prefixes, prefix)) prefixScore = 10;
  else if (inList(rules.weak_prefixes, prefix)) prefixScore = 5;

  // Middle score: fraction of friendly digits (1,3,5,6,9)
  const friendly = new Set(["1","3","5","6","9"]);
  const mids = middle.split("");
  const midFriendly = mids.filter((d) => friendly.has(d)).length;
  const middleScore = middle.length ? Math.round(15 * (midFriendly / middle.length)) : 0;

  // Suffix score
  let suffixScore = 12;
  if (inList(rules.best_suffixes, suffix)) suffixScore = 30;
  else if (inList(rules.good_suffixes, suffix)) suffixScore = 22;
  else if (inList(rules.avoid_suffixes, suffix)) suffixScore = 6;

  // Root score
  const bestTotals = rules.best_totals.split(",").map(Number);
  const neutralTotals = rules.neutral_totals.split(",").map(Number);
  let rootScore = 12;
  if (bestTotals.includes(root)) rootScore = 40;
  else if (neutralTotals.includes(root)) rootScore = 28;

  const total = prefixScore + middleScore + suffixScore + rootScore;
  let verdict = "⚠️ Weak";
  if (total >= 85) verdict = "🌟 Excellent";
  else if (total >= 70) verdict = "✅ Good";
  else if (total >= 55) verdict = "➖ Average";

  return { root, prefix, middle, suffix, prefixScore, middleScore, suffixScore, rootScore, total, verdict };
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generateMiddle(preferDigits = ["1","3","5","6","9"], length = 6) {
  let out = "";
  for (let i = 0; i < length; i++) out += pick(preferDigits);
  return out;
}

/**
 * Generate up to `count` unique numbers according to rules:
 * - Pick prefix from preferred (filter to Indian SIM default: first digit 6-9)
 * - Middle favor friendly digits
 * - Pick suffix from best (or good)
 * - Ensure digital root ∈ best_totals (or neutral as fallback)
 */
export function generateNumbersForRules(rules, count = 50, indiaMode = true) {
  const bestTotals = rules.best_totals.split(",").map(Number);
  const neutralTotals = rules.neutral_totals.split(",").map(Number);

  const preferredPrefixes = rules.preferred_prefixes.split(",")
    .filter(p => indiaMode ? ["6","7","8","9"].includes(p[0]) : true);

  const bestSuffixes = rules.best_suffixes.split(",");
  const goodSuffixes = rules.good_suffixes.split(",");

  const preferDigits = ["1","3","5","6","9"]; // middle-friendly
  const seen = new Set();
  const out = [];

  let tries = 0;
  while (out.length < count && tries < count * 400) {
    tries++;

    const prefix = pick(preferredPrefixes.length ? preferredPrefixes : rules.preferred_prefixes.split(","));
    const suffixPool = Math.random() < 0.7 ? bestSuffixes : goodSuffixes;
    const suffix = pick(suffixPool);
    let middle = generateMiddle(preferDigits, 6);

    // Adjust middle to meet desired root if needed
    let candidate = prefix + middle + suffix;
    let root = digitalRootFromDigits(digitsOf(candidate));

    const targetSets = [bestTotals, neutralTotals];
    let matched = bestTotals.includes(root) || neutralTotals.includes(root);

    // Try to tweak one middle digit a few times
    let tweakCount = 0;
    while (!matched && tweakCount < 8) {
      const idx = 2 + Math.floor(Math.random() * 6); // index within middle
      const asArr = candidate.split("");
      asArr[idx] = pick(preferDigits);
      candidate = asArr.join("");
      root = digitalRootFromDigits(digitsOf(candidate));
      matched = bestTotals.includes(root) || neutralTotals.includes(root);
      tweakCount++;
    }

    if (!matched) continue;
    if (seen.has(candidate)) continue;

    seen.add(candidate);
    const s = scoreNumber(candidate, rules);
    out.push({ number: candidate, ...s });
  }

  // Sort by score desc then by suffix preference
  out.sort((a, b) => b.total - a.total);
  return out.slice(0, count);
}
