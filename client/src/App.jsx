import React, { useState, useEffect } from "react";

/** ---------- Small helpers ---------- */
const asArray = (v) =>
  Array.isArray(v)
    ? v
    : typeof v === "string"
    ? v.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
const asText = (v) => (Array.isArray(v) ? v.join(", ") : v || "");

const digitsOf = (str) =>
  String(str).replace(/\D/g, "").split("").map(Number);

const digitalRootFromDigits = (digs) => {
  let s = digs.reduce((a, b) => a + b, 0);
  while (s > 9) s = String(s).split("").reduce((a, b) => a + Number(b), 0);
  return s === 0 ? 0 : s;
};
const digitalRoot = (str) => digitalRootFromDigits(digitsOf(str));

/** Produce a human-friendly reduction trace:
 * "8+5+...+4 = 69 → 6+9 = 15 → 1+5 = 6"
 */
function reductionStringFromDigits(digs) {
  const firstSum = digs.reduce((a, b) => a + b, 0);
  const parts = [`${digs.join("+")} = ${firstSum}`];
  let s = firstSum;
  while (s > 9) {
    const ds = String(s).split("").map(Number);
    const next = ds.reduce((a, b) => a + b, 0);
    parts.push(`${ds.join("+")} = ${next}`);
    s = next;
  }
  return parts.join(" → ");
}

/** Format "YYYY-MM-DD" → "DD/MM/YYYY" */
function formatDOB(dob) {
  if (!dob) return "";
  const [y, m, d] = dob.split("-");
  if (!y || !m || !d) return dob;
  return `${d}/${m}/${y}`;
}

/** Mirror server scoring: Root 40, Suffix 30, Prefix 15, Middle 15 */
function scoreNumberClient(number, rules) {
  const s = String(number).replace(/\D/g, "");
  const prefix = s.slice(0, 2);
  const middle = s.slice(2, -2);
  const suffix = s.slice(-2);
  const root = digitalRoot(s);

  const bestTotals = asArray(rules.best_totals).map(Number);
  const neutralTotals = asArray(rules.neutral_totals).map(Number);

  const prefPrefixes = asArray(rules.preferred_prefixes);
  const neutPrefixes = asArray(rules.neutral_prefixes);
  const weakPrefixes = asArray(rules.weak_prefixes);

  const bestSuffixes = asArray(rules.best_suffixes);
  const goodSuffixes = asArray(rules.good_suffixes);
  const avoidSuffixes = asArray(rules.avoid_suffixes);

  // Prefix score
  let prefixScore = 9;
  if (prefPrefixes.includes(prefix)) prefixScore = 15;
  else if (neutPrefixes.includes(prefix)) prefixScore = 10;
  else if (weakPrefixes.includes(prefix)) prefixScore = 5;

  // Middle score (friendly digits: 1,3,5,6,9)
  const friendly = new Set(["1", "3", "5", "6", "9"]);
  const mids = middle.split("");
  const midFriendly = mids.filter((d) => friendly.has(d)).length;
  const middleScore = middle.length
    ? Math.round(15 * (midFriendly / middle.length))
    : 0;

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

  return {
    number: s,
    root,
    prefix,
    middle,
    suffix,
    prefixScore,
    middleScore,
    suffixScore,
    rootScore,
    total,
    verdict,
  };
}

/** ---------- Suggestion Box (clean list) ---------- */
const SuggestionBox = ({ rules }) => {
  if (!rules) return null;

  const bestTotals = asText(rules.best_totals) || "3, 6, 9";
  const neutralTotals = asText(rules.neutral_totals) || "1, 5";
  const avoidTotals = asText(rules.avoid_totals) || "2, 4, 7, 8";

  const prefixesBest =
    asText(rules.preferred_prefixes) || "85, 86, 95, 65, 75, 33, 39";
  const middlePrefer = rules.middle_prefer || "3, 6, 9 (with 1 or 5 support)";
  const middleAvoid = rules.middle_avoid || "too many 2/4/7/8";

  const suffixBest = asText(rules.best_suffixes) || "33, 41, 65, 75, 86";
  const suffixGood = asText(rules.good_suffixes) || "50, 59, 66, 19";
  const suffixAvoid =
    asText(rules.avoid_suffixes) || "22, 44, 77, 88, 29/49 type repeats";

  return (
    <section
      style={{
        padding: 16,
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        background: "#fff",
      }}
    >
      <h2 style={{ fontSize: 18, margin: "0 0 10px 0" }}>
        My Suggestions &amp; Calculator Rules
      </h2>

      <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.65 }}>
        <li>
          <strong>Totals {bestTotals}</strong> → best
        </li>
        <li>
          <strong>Totals {neutralTotals}</strong> → neutral
        </li>
        <li>
          <strong>Totals {avoidTotals}</strong> → avoid
          <span style={{ color: "#6b7280" }}>
            {" "}
            (unless prefix/suffix very strong)
          </span>
        </li>
        <li>
          <strong>Prefixes:</strong> {prefixesBest}
        </li>
        <li>
          <strong>Middles:</strong> prefer {middlePrefer}, avoid {middleAvoid}
        </li>
        <li>
          <strong>Suffixes:</strong> {suffixBest}{" "}
          <span style={{ color: "#6b7280" }}>(best)</span>, {suffixGood}{" "}
          <span style={{ color: "#6b7280" }}>(good)</span>, avoid {suffixAvoid}
        </li>
      </ul>
    </section>
  );
};

/** ---------- Dynamic Analysis Box for "Check your Existing number" ---------- */
const AnalysisBox = ({ dob, rules, scored }) => {
  if (!dob || !rules || !scored) return null;

  const dobText = formatDOB(dob);
  // Day Number from day of month
  const dayNum = (() => {
    const [y, m, d] = dob.split("-");
    if (!d) return null;
    return digitalRoot(d);
  })();
  const lifePath = digitalRoot(dob.replace(/\D/g, ""));

  const phoneDigits = digitsOf(scored.number);
  const phoneReduction = reductionStringFromDigits(phoneDigits);

  const bestTotals = asArray(rules.best_totals).map(Number);
  const neutralTotals = asArray(rules.neutral_totals).map(Number);
  const avoidTotals = asArray(rules.avoid_totals).map(Number);

  return (
    <section
      style={{
        marginTop: 16,
        padding: 16,
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        background: "#f9fafb",
      }}
    >
      <h2 style={{ fontSize: 18, margin: "0 0 10px 0" }}>📊 Analysis</h2>

      <div style={{ lineHeight: 1.7 }}>
        <p>
          <strong>🔢 Step 1: Your Date of Birth</strong>
          <br />
          You shared DOB: <strong>{dobText}</strong>
          <br />
          Day Number = <strong>{dayNum}</strong>
          <br />
          Full DOB (Life Path Number) = <strong>{lifePath}</strong>
        </p>

        <p>
          <strong>📞 Step 2: Phone Number</strong>
          <br />
          {scored.number} → <em>{phoneReduction}</em> → <strong>{scored.root}</strong>
        </p>

        <p>
          <strong>⚖️ Step 3: Compatibility Check</strong>
          <br />
          Best totals: <strong>{bestTotals.join(", ") || "3, 6, 9"}</strong>
          <br />
          Neutral: <strong>{neutralTotals.join(", ") || "1, 5"}</strong>
          <br />
          Avoid: <strong>{avoidTotals.join(", ") || "2, 4, 7, 8"}</strong>
        </p>

        <p>
          <strong>🏆 Final Suggestion</strong>
          <br />
          This number scores <strong>{scored.total}</strong>/100 →{" "}
          <strong>{scored.verdict}</strong>.
          <br />
          Prefix <strong>{scored.prefix}</strong>, middle{" "}
          <strong>{scored.middle}</strong>, suffix <strong>{scored.suffix}</strong>, root{" "}
          <strong>{scored.root}</strong>.
          <br />
          If you can choose, favor totals in{" "}
          <strong>{bestTotals.join(", ") || "3, 6, 9"}</strong> with suffix{" "}
          <strong>{asText(rules.best_suffixes)}</strong>.
        </p>
      </div>
    </section>
  );
};

const pill = (txt) => (
  <span
    style={{
      padding: "4px 10px",
      marginRight: 6,
      borderRadius: 999,
      border: "1px solid #e5e7eb",
      fontSize: 12,
    }}
  >
    {txt}
  </span>
);

/* ============================
   General Info helpers
   ============================ */

/** Try to fetch /api/rules. If missing, fall back to synthesizing 1..9 via /api/analyze */
async function fetchAllRulesWithFallback() {
  // 1) Try /api/rules (optional server endpoint)
  try {
    const r = await fetch("/api/rules");
    if (r.ok) {
      const j = await r.json(); // expect [{ life_path, ... }, ...]
      if (Array.isArray(j) && j.length)
        return j
          .map((row) => ({ ...row, life_path: Number(row.life_path) }))
          .sort((a, b) => a.life_path - b.life_path);
    }
  } catch (_) {
    // ignore and fallback
  }

  // 2) Fallback: craft DOBs that reduce to Life Path 1..9 and call /api/analyze
  function dobForTargetLP(target) {
    // brute-force day 1..28 for 1990-01-DD to match digital root
    for (let dd = 1; dd <= 28; dd++) {
      const dob = `1990-01-${String(dd).padStart(2, "0")}`;
      const lp = digitalRoot(dob.replace(/\D/g, ""));
      if (lp === target) return dob;
    }
    return `1990-01-0${target}`; // fallback (shouldn't hit)
  }

  const results = [];
  for (let lp = 1; lp <= 9; lp++) {
    const dob = dobForTargetLP(lp);
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dob, count: 0 }),
    });
    const j = await res.json();
    if (res.ok && j?.rules) {
      results.push({ life_path: lp, ...j.rules });
    }
  }
  return results.sort((a, b) => a.life_path - b.life_path);
}

/** Derive short positive/negative effects text from a rule row */
function deriveEffects(row) {
  const best = asArray(row.best_totals).join(", ") || "3, 6, 9";
  const avoid = asArray(row.avoid_totals).join(", ") || "2, 4, 7, 8";
  const prefP = asArray(row.preferred_prefixes).slice(0, 4).join(", ");
  const bestS = asArray(row.best_suffixes).slice(0, 4).join(", ");
  const avoidS = asArray(row.avoid_suffixes).slice(0, 4).join(", ");

  const positive = `Flows well with totals ${best}. Prefer prefixes ${prefP}; suffixes ${bestS}. Helps harmony, momentum, and support for this Life Path.`;
  const negative = `Avoid totals ${avoid}; risky suffixes ${avoidS}. May bring friction, delays, or scattered results for this Life Path.`;
  return { positive, negative };
}

/** ---------- Main App with Tabs ---------- */
export default function App() {
  const [activeTab, setActiveTab] = useState("find"); // 'find' | 'check' | 'general'

  // Shared state
  const [dob, setDob] = useState("");

  // Tab 1: Find your Number
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const lifePath = data?.input?.lifePath;
  const birthDay = data?.input?.birthDay;
  const rules = data?.rules;
  const generated = data?.generated || [];

  async function analyze() {
    setError("");
    setLoading(true);
    setData(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dob, count: 50 }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setData(j);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // Tab 2: Check your Existing number
  const [numberToCheck, setNumberToCheck] = useState("");
  const [checkLoading, setCheckLoading] = useState(false);
  const [checkError, setCheckError] = useState("");
  const [checkRules, setCheckRules] = useState(null);
  const [checkResult, setCheckResult] = useState(null);

  async function checkExistingNumber() {
    setCheckError("");
    setCheckLoading(true);
    setCheckResult(null);
    try {
      // Reuse /api/analyze to fetch Life Path + rules (no generation needed)
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dob, count: 0 }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to load rules");
      const r = j.rules;
      setCheckRules(r);
      const scored = scoreNumberClient(numberToCheck, r);
      setCheckResult({
        input: {
          dob,
          number: numberToCheck,
          lifePath: j.input?.lifePath,
          birthDay: j.input?.birthDay,
        },
        scored,
      });
    } catch (e) {
      setCheckError(e.message);
    } finally {
      setCheckLoading(false);
    }
  }

  // Tab 3: General Info state + loader
  const [generalLoading, setGeneralLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [allRules, setAllRules] = useState([]);

  useEffect(() => {
    if (activeTab !== "general" || allRules.length) return;
    (async () => {
      try {
        setGeneralError("");
        setGeneralLoading(true);
        const rows = await fetchAllRulesWithFallback();
        setAllRules(rows || []);
      } catch (e) {
        setGeneralError(e.message || "Failed to load rules");
      } finally {
        setGeneralLoading(false);
      }
    })();
  }, [activeTab, allRules.length]);

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Inter, system-ui, Arial",
      }}
    >
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Mobile Numerology</h1>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        <button
          onClick={() => setActiveTab("find")}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            background: activeTab === "find" ? "#111827" : "#fff",
            color: activeTab === "find" ? "#fff" : "#111827",
            cursor: "pointer",
          }}
        >
          Find your Number
        </button>
        <button
          onClick={() => setActiveTab("check")}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            background: activeTab === "check" ? "#111827" : "#fff",
            color: activeTab === "check" ? "#fff" : "#111827",
            cursor: "pointer",
          }}
        >
          Check your Existing number
        </button>
        <button
          onClick={() => setActiveTab("general")}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            background: activeTab === "general" ? "#111827" : "#fff",
            color: activeTab === "general" ? "#fff" : "#111827",
            cursor: "pointer",
          }}
        >
          General Info
        </button>
      </div>

      {/* ====== Tab 1: Find your Number ====== */}
      {activeTab === "find" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 20 }}>
            Enter a DOB, we’ll compute Life Path & Birth Day, fetch rules from
            SQLite, and generate 50 aligned numbers.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: 12,
              alignItems: "end",
              marginBottom: 24,
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 6,
                }}
              >
                Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                style={{
                  width: "100%",
                  padding: 10,
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                }}
              />
            </div>
            <button
              onClick={analyze}
              disabled={!dob || loading}
              style={{
                padding: "12px 18px",
                borderRadius: 12,
                border: "1px solid #111827",
                background: "#111827",
                color: "white",
                cursor: "pointer",
                minWidth: 200,
              }}
            >
              {loading ? "Analyzing..." : "Generate 50 Numbers"}
            </button>
          </div>

          {error && (
            <div style={{ color: "#b91c1c", marginBottom: 16 }}>{error}</div>
          )}

          {data && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    padding: 16,
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                  }}
                >
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    Life Path
                  </div>
                  <div style={{ fontSize: 22 }}>{lifePath}</div>
                  {!!rules && (
                    <>
                      <div style={{ marginTop: 8 }}>
                        {pill(`Best totals: ${asText(rules.best_totals)}`)}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        {pill(`Neutral: ${asText(rules.neutral_totals)}`)}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        {pill(`Avoid: ${asText(rules.avoid_totals)}`)}
                      </div>
                    </>
                  )}
                </div>

                <div
                  style={{
                    padding: 16,
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                  }}
                >
                  <div style={{ fontSize: 12, color: "#6b7280" }}>
                    Birth Day
                  </div>
                  <div style={{ fontSize: 22 }}>{birthDay}</div>
                  {!!rules && (
                    <>
                      <div style={{ marginTop: 8 }}>
                        {pill(`Prefixes: ${asText(rules.preferred_prefixes)}`)}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        {pill(`Suffixes(best): ${asText(rules.best_suffixes)}`)}
                      </div>
                    </>
                  )}
                </div>

                <SuggestionBox rules={rules} />
              </div>

              <div
                style={{
                  overflow: "auto",
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                }}
              >
                <table
                  style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}
                >
                  <thead style={{ background: "#f9fafb" }}>
                    <tr>
                      {[
                        "#",
                        "Number",
                        "Root",
                        "Prefix",
                        "Middle",
                        "Suffix",
                        "Score",
                        "Verdict",
                      ].map((h) => (
                        <th
                          key={h}
                          style={{
                            textAlign: "left",
                            padding: 10,
                            borderBottom: "1px solid #e5e7eb",
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {generated.map((row, i) => (
                      <tr key={row.number} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: 10 }}>{i + 1}</td>
                        <td
                          style={{
                            padding: 10,
                            fontFamily: "ui-monospace, SFMono-Regular, Menlo",
                          }}
                        >
                          {row.number}
                        </td>
                        <td style={{ padding: 10 }}>{row.root}</td>
                        <td style={{ padding: 10 }}>{row.prefix}</td>
                        <td style={{ padding: 10 }}>{row.middle}</td>
                        <td style={{ padding: 10 }}>{row.suffix}</td>
                        <td style={{ padding: 10, fontWeight: 600 }}>{row.total}</td>
                        <td style={{ padding: 10 }}>{row.verdict}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ color: "#6b7280", marginTop: 10 }}>
                * Numbers are generated to favor preferred prefixes/suffixes and
                friendly middles; then filtered/tweaked so their digital root
                matches your best/neutral totals.
              </p>
            </>
          )}
        </>
      )}

      {/* ====== Tab 2: Check your Existing number ====== */}
      {activeTab === "check" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 20 }}>
            Enter your DOB and an existing phone number to get a detailed score
            & verdict (no generation).
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr auto",
              gap: 12,
              alignItems: "end",
              marginBottom: 24,
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 6,
                }}
              >
                Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                style={{
                  width: "100%",
                  padding: 10,
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                }}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 6,
                }}
              >
                Existing Phone Number (10 digits)
              </label>
              <input
                type="text"
                value={numberToCheck}
                onChange={(e) => setNumberToCheck(e.target.value)}
                placeholder="e.g. 8589898914"
                style={{
                  width: "100%",
                  padding: 10,
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                }}
              />
            </div>
            <button
              onClick={checkExistingNumber}
              disabled={!dob || !numberToCheck || checkLoading}
              style={{
                padding: "12px 18px",
                borderRadius: 12,
                border: "1px solid #111827",
                background: "#111827",
                color: "white",
                cursor: "pointer",
                minWidth: 220,
              }}
            >
              {checkLoading ? "Checking..." : "Score this Number"}
            </button>
          </div>

          {checkError && (
            <div style={{ color: "#b91c1c", marginBottom: 16 }}>{checkError}</div>
          )}

          {checkRules && <SuggestionBox rules={checkRules} />}

          {checkResult && (
            <>
              <div
                style={{
                  marginTop: 16,
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div style={{ background: "#f9fafb", padding: 12, fontWeight: 600 }}>
                  Analysis for {checkResult.input.number}
                </div>
                <div
                  style={{
                    padding: 12,
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ color: "#6b7280", fontSize: 12 }}>Root</div>
                    <div style={{ fontSize: 18 }}>{checkResult.scored.root}</div>
                  </div>
                  <div>
                    <div style={{ color: "#6b7280", fontSize: 12 }}>
                      Prefix / Middle / Suffix
                    </div>
                    <div
                      style={{
                        fontFamily: "ui-monospace, SFMono-Regular, Menlo",
                      }}
                    >
                      {checkResult.scored.prefix} / {checkResult.scored.middle} /{" "}
                      {checkResult.scored.suffix}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "#6b7280", fontSize: 12 }}>Score</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>
                      {checkResult.scored.total}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "#6b7280", fontSize: 12 }}>Verdict</div>
                    <div style={{ fontSize: 18 }}>
                      {checkResult.scored.verdict}
                    </div>
                  </div>
                </div>

                <div style={{ padding: 12, borderTop: "1px solid #f3f4f6" }}>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>
                    Component Scores
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 12,
                    }}
                  >
                    <div>
                      Prefix: <strong>{checkResult.scored.prefixScore}</strong> / 15
                    </div>
                    <div>
                      Middle: <strong>{checkResult.scored.middleScore}</strong> / 15
                    </div>
                    <div>
                      Suffix: <strong>{checkResult.scored.suffixScore}</strong> / 30
                    </div>
                    <div>
                      Root: <strong>{checkResult.scored.rootScore}</strong> / 40
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic explanation box */}
              <AnalysisBox
                dob={dob}
                rules={checkRules}
                scored={checkResult.scored}
              />
            </>
          )}
        </>
      )}

      {/* ====== Tab 3: General Info (all life paths) ====== */}
      {activeTab === "general" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 16 }}>
            Favourable & negative numbers, prefixes/suffixes, and effects for each Life Path (1–9).
          </p>

          {generalError && (
            <div style={{ color: "#b91c1c", marginBottom: 12 }}>{generalError}</div>
          )}
          {generalLoading && <div>Loading general information…</div>}

          {!generalLoading && allRules.length > 0 && (
            <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: 12 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead style={{ background: "#f9fafb" }}>
                  <tr>
                    {[
                      "Life Path",
                      "Favourable Totals",
                      "Neutral",
                      "Avoid",
                      "Preferred Prefixes",
                      "Best Suffixes",
                      "Avoid Suffixes",
                      "Positive Effects",
                      "Negative Effects",
                    ].map((h) => (
                      <th
                        key={h}
                        style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e5e7eb" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allRules.map((row) => {
                    const { positive, negative } = deriveEffects(row);
                    return (
                      <tr key={row.life_path} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: 10, fontWeight: 600 }}>{row.life_path}</td>
                        <td style={{ padding: 10 }}>{asText(row.best_totals)}</td>
                        <td style={{ padding: 10 }}>{asText(row.neutral_totals)}</td>
                        <td style={{ padding: 10 }}>{asText(row.avoid_totals)}</td>
                        <td style={{ padding: 10 }}>{asText(row.preferred_prefixes)}</td>
                        <td style={{ padding: 10 }}>{asText(row.best_suffixes)}</td>
                        <td style={{ padding: 10 }}>{asText(row.avoid_suffixes)}</td>
                        <td style={{ padding: 10, minWidth: 260 }}>{positive}</td>
                        <td style={{ padding: 10, minWidth: 260 }}>{negative}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
