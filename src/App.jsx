import React, { useState, useEffect } from "react";
import {
  asArray, asText,
  digitsOf, digitalRoot, digitalRootFromDigits,
  reductionStringFromDigits, formatDOB,
  lifePathFromDOB, pickRulesForLifePath as pickRules,
  scoreNumberClient, generateNumbersForRules,
} from "./numerology.js";

import rulesJson from "./data/rules_advanced_v2.4.json";

// Try to import v2.4 rules JSON; if missing, show an instructional banner
// let rulesJson = { systems: { pythagorean: { life_paths: [] }, chaldean: { life_paths: [] }, modern_compound: { life_paths: [] } } };
// try {
//   rulesJson = await import("./data/rules_advanced_v2.4.json");
//   rulesJson = rulesJson.default || rulesJson;
// } catch (e) {
//   // keep placeholder; UI will show a setup note
// }

const pill = (txt) => (
  <span style={{ padding: "4px 10px", marginRight: 6, borderRadius: 999, border: "1px solid #e5e7eb", fontSize: 12 }}>
    {txt}
  </span>
);

const SuggestionBox = ({ rules }) => {
  if (!rules) return null;
  const bestTotals = asText(rules.best_totals) || "3, 6, 9";
  const neutralTotals = asText(rules.neutral_totals) || "1, 5";
  const avoidTotals = asText(rules.avoid_totals) || "2, 4, 7, 8";
  const prefixesBest = asText(rules.preferred_prefixes) || "85, 86, 95, 65, 75, 33, 39";
  const middlePrefer = rules.middle_prefer || "3, 6, 9 (with 1 or 5 support)";
  const middleAvoid = rules.middle_avoid || "too many 2/4/7/8";
  const suffixBest = asText(rules.best_suffixes) || "33, 41, 65, 75, 86";
  const suffixGood = asText(rules.good_suffixes) || "50, 59, 66, 19";
  const suffixAvoid = asText(rules.avoid_suffixes) || "22, 44, 77, 88, 29/49 type repeats";
  return (
    <section style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12, background: "#fff" }}>
      <h2 style={{ fontSize: 18, margin: "0 0 10px 0" }}>My Suggestions &amp; Calculator Rules</h2>
      <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.65 }}>
        <li><strong>Totals {bestTotals}</strong> → best</li>
        <li><strong>Totals {neutralTotals}</strong> → neutral</li>
        <li><strong>Totals {avoidTotals}</strong> → avoid <span style={{ color: "#6b7280" }}>(unless prefix/suffix very strong)</span></li>
        <li><strong>Prefixes:</strong> {prefixesBest}</li>
        <li><strong>Middles:</strong> prefer {middlePrefer}, avoid {middleAvoid}</li>
        <li><strong>Suffixes:</strong> {suffixBest} <span style={{ color: "#6b7280" }}>(best)</span>, {suffixGood} <span style={{ color: "#6b7280" }}>(good)</span>, avoid {suffixAvoid}</li>
      </ul>
    </section>
  );
};

const AnalysisBox = ({ dob, rules, scored }) => {
  if (!dob || !rules || !scored) return null;
  const dobText = formatDOB(dob);
  const [y, m, d] = dob.split("-");
  const dayNum = d ? digitalRoot(d) : null;
  const lifePath = digitalRoot(dob.replace(/\D/g, ""));
  const phoneDigits = digitsOf(scored.number);
  const phoneReduction = reductionStringFromDigits(phoneDigits);
  const bestTotals = asArray(rules.best_totals).map(Number);
  const neutralTotals = asArray(rules.neutral_totals).map(Number);
  const avoidTotals = asArray(rules.avoid_totals).map(Number);
  return (
    <section style={{ marginTop: 16, padding: 16, border: "1px solid #e5e7eb", borderRadius: 12, background: "#f9fafb" }}>
      <h2 style={{ fontSize: 18, margin: "0 0 10px 0" }}>📊 Analysis</h2>
      <div style={{ lineHeight: 1.7 }}>
        <p><strong>🔢 Step 1: Your Date of Birth</strong><br />You shared DOB: <strong>{dobText}</strong><br />Day Number = <strong>{dayNum}</strong><br />Full DOB (Life Path Number) = <strong>{lifePath}</strong></p>
        <p><strong>📞 Step 2: Phone Number</strong><br />{scored.number} → <em>{phoneReduction}</em> → <strong>{scored.root}</strong></p>
        <p><strong>⚖️ Step 3: Compatibility Check</strong><br />Best totals: <strong>{bestTotals.join(", ") || "3, 6, 9"}</strong><br />Neutral: <strong>{neutralTotals.join(", ") || "1, 5"}</strong><br />Avoid: <strong>{avoidTotals.join(", ") || "2, 4, 7, 8"}</strong></p>
        <p><strong>🏆 Final Suggestion</strong><br />This number scores <strong>{scored.total}</strong>/100 → <strong>{scored.verdict}</strong>.<br />Prefix <strong>{scored.prefix}</strong>, middle <strong>{scored.middle}</strong>, suffix <strong>{scored.suffix}</strong>, root <strong>{scored.root}</strong>.<br />If you can choose, favor totals in <strong>{bestTotals.join(", ") || "3, 6, 9"}</strong> with suffix <strong>{asText(rules.best_suffixes)}</strong>.</p>
      </div>
    </section>
  );
};

export default function App() {
  const [systemKey, setSystemKey] = useState("pythagorean");
  const [activeTab, setActiveTab] = useState("find");
  const [dob, setDob] = useState("");

  const systems = rulesJson.systems || {};
  const system  = systems?.[systemKey] || { life_paths: [] };
  const lifePaths = system?.life_paths || [];

  // v2.4 missing banner
  const rulesLoaded = (lifePaths && lifePaths.length > 0);

  // Tab 1 state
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
      const lp = lifePathFromDOB(dob);
      if (!lp) throw new Error("Invalid DOB");
      const r = pickRules(lifePaths, lp);
      if (!r) throw new Error(`No rules for Life Path ${lp}`);
      const gens = generateNumbersForRules(50, r);
      setData({ input: { lifePath: lp, birthDay: digitalRoot(dob.split("-")[2] || ""), dob }, rules: r, generated: gens });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // Tab 2: Check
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
      const lp = lifePathFromDOB(dob);
      if (!lp) throw new Error("Invalid DOB");
      const r = pickRules(lifePaths, lp);
      if (!r) throw new Error(`No rules for Life Path ${lp}`);
      setCheckRules(r);
      const scored = scoreNumberClient(numberToCheck, r);
      setCheckResult({ input: { dob, number: numberToCheck, lifePath: lp, birthDay: digitalRoot(dob.split("-")[2] || "") }, scored });
    } catch (e) {
      setCheckError(e.message);
    } finally {
      setCheckLoading(false);
    }
  }

  // Tab 3: General
  const [generalLoading, setGeneralLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [allRules, setAllRules] = useState([]);
  useEffect(() => {
    if (activeTab !== "general") return;
    (async () => {
      try {
        setGeneralError("");
        setGeneralLoading(true);
        const rows = (lifePaths || []).map((row) => ({ ...row, life_path: Number(row.life_path) })).sort((a, b) => a.life_path - b.life_path);
        setAllRules(rows);
      } catch (e) {
        setGeneralError(e.message || "Failed to load rules");
      } finally {
        setGeneralLoading(false);
      }
    })();
  }, [activeTab, systemKey, lifePaths]);

  return (
    <div style={{ maxWidth: 1100, margin: "40px auto", padding: 24, fontFamily: "Inter, system-ui, Arial" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {["chaldean", "pythagorean", "modern_compound"].map((k) => (
          <button key={k} onClick={() => setSystemKey(k)}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb",
            background: systemKey === k ? "#111827" : "#fff",
            color: systemKey === k ? "#fff" : "#111827", cursor: "pointer" }}>{k === "chaldean" ? "Chaldean" : k === "pythagorean" ? "Pythagorean" : "Modern Compound"}</button>
        ))}
      </div>

      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Mobile Numerology (v2.4)</h1>

      {!rulesLoaded && (
        <div style={{ padding: 12, border: "1px dashed #f59e0b", background: "#fff7ed", borderRadius: 10, marginBottom: 16 }}>
          <strong>Setup:</strong> Drop your <code>rules_advanced_v2.4.json</code> into <code>src/data/</code> and rebuild.<br/>
          (I looked for <code>src/data/rules_advanced_v2.4.json</code> but couldn't find it.)
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        <button onClick={() => setActiveTab("find")} style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: activeTab === "find" ? "#111827" : "#fff", color: activeTab === "find" ? "#fff" : "#111827", cursor: "pointer" }}>Find your Number</button>
        <button onClick={() => setActiveTab("check")} style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: activeTab === "check" ? "#111827" : "#fff", color: activeTab === "check" ? "#fff" : "#111827", cursor: "pointer" }}>Check your Existing number</button>
        <button onClick={() => setActiveTab("general")} style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: activeTab === "general" ? "#111827" : "#fff", color: activeTab === "general" ? "#fff" : "#111827", cursor: "pointer" }}>General Info</button>
      </div>

      {activeTab === "find" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 20 }}>Enter a DOB, we’ll compute Life Path & Birth Day, apply your rules (v2.4), and generate 50 aligned numbers — all in the browser.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end", marginBottom: 24 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6 }}>Date of Birth</label>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} style={{ width: "100%", padding: 10, border: "1px solid #e5e7eb", borderRadius: 10 }} />
            </div>
            <button onClick={analyze} disabled={!dob || loading || !rulesLoaded} style={{ padding: "12px 18px", borderRadius: 12, border: "1px solid #111827", background: "#111827", color: "white", cursor: "pointer", minWidth: 200 }}>
              {loading ? "Analyzing..." : "Generate 50 Numbers"}
            </button>
          </div>
          {error && <div style={{ color: "#b91c1c", marginBottom: 16 }}>{error}</div>}
          {data && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 16 }}>
                <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
                  <div style={{ fontSize: 12, color: "#6b7280" }}>Life Path</div>
                  <div style={{ fontSize: 22 }}>{lifePath}</div>
                  {!!rules && (<>
                    <div style={{ marginTop: 8 }}>{pill(`Best totals: ${asText(rules.best_totals)}`)}</div>
                    <div style={{ marginTop: 6 }}>{pill(`Neutral: ${asText(rules.neutral_totals)}`)}</div>
                    <div style={{ marginTop: 6 }}>{pill(`Avoid: ${asText(rules.avoid_totals)}`)}</div>
                  </>)}
                </div>
                <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
                  <div style={{ fontSize: 12, color: "#6b7280" }}>Birth Day</div>
                  <div style={{ fontSize: 22 }}>{birthDay}</div>
                  {!!rules && (<>
                    <div style={{ marginTop: 8 }}>{pill(`Prefixes: ${asText(rules.preferred_prefixes)}`)}</div>
                    <div style={{ marginTop: 6 }}>{pill(`Suffixes(best): ${asText(rules.best_suffixes)}`)}</div>
                  </>)}
                </div>
                <SuggestionBox rules={rules} />
              </div>
              <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: 12 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                  <thead style={{ background: "#f9fafb" }}>
                    <tr>{["#", "Number", "Total (root)", "Prefix", "Middle", "Suffix", "Score", "Verdict"].map((h) => (<th key={h} style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e5e7eb" }}>{h}</th>))}</tr>
                  </thead>
                  <tbody>
                    {generated.map((row, i) => (
                      <tr key={row.number} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: 10 }}>{i + 1}</td>
                        <td style={{ padding: 10, fontFamily: "ui-monospace, SFMono-Regular, Menlo" }}>{row.number}</td>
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
              <p style={{ color: "#6b7280", marginTop: 10 }}>* Numbers are generated to favor preferred prefixes/suffixes and friendly middles; then filtered so their digital root matches your best/neutral totals.</p>
            </>
          )}
        </>
      )}

      {activeTab === "check" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 20 }}>Enter your DOB and an existing phone number to get a detailed score & verdict (no generation).</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end", marginBottom: 24 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6 }}>Date of Birth</label>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} style={{ width: "100%", padding: 10, border: "1px solid #e5e7eb", borderRadius: 10 }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6 }}>Existing Phone Number (10 digits)</label>
              <input type="text" value={numberToCheck} onChange={(e) => setNumberToCheck(e.target.value)} placeholder="e.g. 8589898914" style={{ width: "100%", padding: 10, border: "1px solid #e5e7eb", borderRadius: 10 }} />
            </div>
            <button onClick={checkExistingNumber} disabled={!dob || !numberToCheck || checkLoading || !rulesLoaded} style={{ padding: "12px 18px", borderRadius: 12, border: "1px solid #111827", background: "#111827", color: "white", cursor: "pointer", minWidth: 220 }}>
              {checkLoading ? "Checking..." : "Score this Number"}
            </button>
          </div>
          {checkError && <div style={{ color: "#b91c1c", marginBottom: 16 }}>{checkError}</div>}
          {checkRules && <SuggestionBox rules={checkRules} />}
          {checkResult && (<>
            <div style={{ marginTop: 16, border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ background: "#f9fafb", padding: 12, fontWeight: 600 }}>Analysis for {checkResult.input.number}</div>
              <div style={{ padding: 12, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                <div><div style={{ color: "#6b7280", fontSize: 12 }}>Total (root)</div><div style={{ fontSize: 18 }}>{checkResult.scored.root}</div></div>
                <div><div style={{ color: "#6b7280", fontSize: 12 }}>Prefix / Middle / Suffix</div><div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo" }}>{checkResult.scored.prefix} / {checkResult.scored.middle} / {checkResult.scored.suffix}</div></div>
                <div><div style={{ color: "#6b7280", fontSize: 12 }}>Score</div><div style={{ fontSize: 18, fontWeight: 700 }}>{checkResult.scored.total}</div></div>
                <div><div style={{ color: "#6b7280", fontSize: 12 }}>Verdict</div><div style={{ fontSize: 18 }}>{checkResult.scored.verdict}</div></div>
              </div>
            </div>
            <AnalysisBox dob={dob} rules={checkRules} scored={checkResult.scored} />
          </>)}
        </>
      )}

      {activeTab === "general" && (
        <>
          <p style={{ color: "#6b7280", marginBottom: 16 }}>Favourable & negative numbers, prefixes/suffixes, and effects for each Life Path (1–9).</p>
          {generalError && <div style={{ color: "#b91c1c", marginBottom: 12 }}>{generalError}</div>}
          {generalLoading && <div>Loading general information…</div>}
          {!generalLoading && (lifePaths?.length ?? 0) > 0 && (
            <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: 12 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead style={{ background: "#f9fafb" }}>
                  <tr>{["Life Path","Favourable Totals","Neutral","Avoid","Preferred Prefixes","Best Suffixes","Avoid Suffixes","Preferred Middles","Middle Effects (+ / −)","Positive Effects","Negative Effects"].map((h)=>(<th key={h} style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e5e7eb" }}>{h}</th>))}</tr>
                </thead>
                <tbody>
                  {lifePaths.map((row) => {
                    const best = asText(row.best_totals);
                    const neutral = asText(row.neutral_totals);
                    const avoid = asText(row.avoid_totals);
                    const prefP = asText(row.preferred_prefixes);
                    const bestS = asText(row.best_suffixes);
                    const avoidS = asText(row.avoid_suffixes);
                    const prefer = (row.middle_prefer && String(row.middle_prefer)) || "3, 6, 9 (with 1 or 5 support)";
                    const avoidM  = (row.middle_avoid  && String(row.middle_avoid))  || "too many 2/4/7/8";
                    const posM = row.middle_positive_effects || `Use middles with more of ${prefer}. Stabilizes flow and reinforces strengths.`;
                    const negM = row.middle_negative_effects || `Avoid middles with ${avoidM}. Can dilute focus or create friction.`;
                    const pos = row.positive_effects || `Flows well with totals ${best}. Prefer prefixes ${prefP}; suffixes ${bestS}.`;
                    const neg = row.negative_effects || `Avoid totals ${avoid}; risky suffixes ${avoidS}.`;
                    return (
                      <tr key={row.life_path} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: 10, fontWeight: 600 }}>{row.life_path}</td>
                        <td style={{ padding: 10 }}>{best}</td>
                        <td style={{ padding: 10 }}>{neutral}</td>
                        <td style={{ padding: 10 }}>{avoid}</td>
                        <td style={{ padding: 10 }}>{prefP}</td>
                        <td style={{ padding: 10 }}>{bestS}</td>
                        <td style={{ padding: 10 }}>{avoidS}</td>
                        <td style={{ padding: 10 }}>{prefer}</td>
                        <td style={{ padding: 10, minWidth: 260 }}><div><strong>+</strong> {posM}</div><div><strong>−</strong> {negM}</div></td>
                        <td style={{ padding: 10, minWidth: 260 }}>{pos}</td>
                        <td style={{ padding: 10, minWidth: 260 }}>{neg}</td>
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
