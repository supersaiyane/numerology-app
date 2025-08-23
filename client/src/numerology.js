// ---------- Helpers ----------
export const digitsOf = (str) => String(str).replace(/\D/g, "").split("").map(Number);

export const digitalRootFromDigits = (digs) => {
  let s = digs.reduce((a, b) => a + b, 0);
  while (s > 9) s = String(s).split("").reduce((a, b) => a + Number(b), 0);
  return s === 0 ? 0 : s;
};
export const digitalRoot = (str) => digitalRootFromDigits(digitsOf(str));

export const asArray = (v) =>
  Array.isArray(v) ? v : typeof v === "string" ? v.split(",").map(s=>s.trim()).filter(Boolean) : [];
export const asText = (v) => (Array.isArray(v) ? v.join(", ") : (v || ""));

export const reductionStringFromDigits = (digs) => {
  const first = digs.reduce((a,b)=>a+b,0);
  const parts = [`${digs.join("+")} = ${first}`];
  let s = first;
  while (s > 9) {
    const ds = String(s).split("").map(Number);
    const nxt = ds.reduce((a,b)=>a+b,0);
    parts.push(`${ds.join("+")} = ${nxt}`);
    s = nxt;
  }
  return parts.join(" → ");
};

export const formatDOB = (dob) => {
  if (!dob) return "";
  const [y,m,d] = dob.split("-");
  if (!y||!m||!d) return dob;
  return `${d}/${m}/${y}`;
};

// ---------- Rules selection ----------
export function lifePathFromDOB(dob) {
  if (!dob) return null;
  return digitalRoot(dob.replace(/\D/g,""));
}

export function pickRulesForLifePath(allRules, lifePath) {
  return allRules.find(r => Number(r.life_path) === Number(lifePath)) || null;
}

// ---------- Scoring (same logic) ----------
export function scoreNumberClient(number, rules) {
  const s = String(number).replace(/\D/g, "");
  const prefix = s.slice(0,2);
  const middle = s.slice(2,-2);
  const suffix = s.slice(-2);
  const root   = digitalRoot(s);

  const bestTotals    = asArray(rules.best_totals).map(Number);
  const neutralTotals = asArray(rules.neutral_totals).map(Number);

  const prefPrefixes  = asArray(rules.preferred_prefixes);
  const neutPrefixes  = asArray(rules.neutral_prefixes);
  const weakPrefixes  = asArray(rules.weak_prefixes);

  const bestSuffixes  = asArray(rules.best_suffixes);
  const goodSuffixes  = asArray(rules.good_suffixes);
  const avoidSuffixes = asArray(rules.avoid_suffixes);

  // Prefix score
  let prefixScore = 9;
  if (prefPrefixes.includes(prefix)) prefixScore = 15;
  else if (neutPrefixes.includes(prefix)) prefixScore = 10;
  else if (weakPrefixes.includes(prefix)) prefixScore = 5;

  // Middle score: friendly digits 1,3,5,6,9
  const friendly = new Set(["1","3","5","6","9"]);
  const mids = middle.split("");
  const midFriendly = mids.filter(d => friendly.has(d)).length;
  const middleScore = middle.length ? Math.round(15 * (midFriendly / middle.length)) : 0;

  // Suffix score
  let suffixScore = 12;
  if (bestSuffixes.includes(suffix)) suffixScore = 30;
  else if (goodSuffixes.includes(suffix)) suffixScore = 22;
  else if (avoidSuffixes.includes(suffix)) suffixScore = 6;

  // Root score
  let rootScore = 12;
  if (bestTotals.includes(root)) rootScore = 40;
  else if (neutralTotals.includes(root)) rootScore = 28;

  const total = prefixScore + middleScore + suffixScore + rootScore;
  let verdict = "⚠️ Weak";
  if (total >= 85) verdict = "🌟 Excellent";
  else if (total >= 70) verdict = "✅ Good";
  else if (total >= 55) verdict = "➖ Average";

  return { number:s, root, prefix, middle, suffix, prefixScore, middleScore, suffixScore, rootScore, total, verdict };
}

// ---------- Generator ----------
function pick(arr) { return arr[Math.floor(Math.random()*arr.length)]; }

export function generateNumbersForRules(count, rules) {
  const prefP = asArray(rules.preferred_prefixes);
  const bestS = asArray(rules.best_suffixes);
  const goodS = asArray(rules.good_suffixes);
  const avoidS = new Set(asArray(rules.avoid_suffixes));

  const preferDigits = (String(rules.middle_prefer||"")).match(/\d/g) || ["1","3","5","6","9"];
  const middleLen = 6;

  const wantRoots = [...asArray(rules.best_totals), ...asArray(rules.neutral_totals)].map(Number);

  const out = new Map();
  let guard = 0;

  while (out.size < count && guard < count*200) {
    guard++;

    const prefix = prefP.length ? pick(prefP) : String(Math.floor(Math.random()*90)+10);
    const suffixPool = Math.random() < 0.7 ? bestS : goodS.length ? goodS : bestS;
    let suffix = suffixPool.length ? pick(suffixPool) : String(Math.floor(Math.random()*90)+10).padStart(2,"0");
    if (avoidS.has(suffix)) continue;

    let middle = "";
    for (let i=0;i<middleLen;i++) middle += pick(preferDigits);

    const candidate = `${prefix}${middle}${suffix}`;
    const root = digitalRoot(candidate);
    if (!wantRoots.includes(root)) continue;

    const scored = scoreNumberClient(candidate, rules);
    out.set(candidate, { ...scored });
  }

  return [...out.values()].sort((a,b)=>b.total - a.total).slice(0, count);
}

export const explainPhone = (num) => reductionStringFromDigits(digitsOf(num));
