import React, { useMemo, useState } from "react";

/** Helper to normalize API fields that might be arrays or strings */
const asText = (v) => (Array.isArray(v) ? v.join(", ") : (v || ""));

const SuggestionBox = ({ rules }) => {
  if (!rules) return null;

  const bestTotals    = asText(rules.best_totals)   || "3, 6, 9";
  const neutralTotals = asText(rules.neutral_totals) || "1, 5";
  const avoidTotals   = asText(rules.avoid_totals)   || "2, 4, 7, 8";

  const prefixesBest  = asText(rules.preferred_prefixes) || "85, 86, 95, 65, 75, 33, 39";

  const middlePrefer  = rules.middle_prefer || "3, 6, 9 (with 1 or 5 support)";
  const middleAvoid   = rules.middle_avoid  || "too many 2/4/7/8";

  const suffixBest    = asText(rules.best_suffixes) || "33, 41, 65, 75, 86";
  const suffixGood    = asText(rules.good_suffixes) || "50, 59, 66, 19";
  const suffixAvoid   = asText(rules.avoid_suffixes) || "22, 44, 77, 88, 29/49 type repeats";

  return (
    <section
      style={{
        padding: 16,
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        background: "#fff"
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
          <span style={{ color: "#6b7280" }}> (unless prefix/suffix very strong)</span>
        </li>
        <li>
          <strong>Prefixes:</strong> {prefixesBest}
        </li>
        <li>
          <strong>Middles:</strong> prefer {middlePrefer}, avoid {middleAvoid}
        </li>
        <li>
          <strong>Suffixes:</strong> {suffixBest} <span style={{ color: "#6b7280" }}>(best)</span>, {suffixGood} <span style={{ color: "#6b7280" }}>(good)</span>, avoid {suffixAvoid}
        </li>
      </ul>
    </section>
  );
};

const pill = (txt) => (
  <span style={{
    padding: "4px 10px", marginRight: 6, borderRadius: 999,
    border: "1px solid #e5e7eb", fontSize: 12
  }}>{txt}</span>
);

export default function App() {
  const [dob, setDob] = useState("");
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
        body: JSON.stringify({ dob, count: 50 })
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

  return (
    <div style={{ maxWidth: 1100, margin: "40px auto", padding: 24, fontFamily: "Inter, system-ui, Arial" }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Mobile Numerology (Single Page)</h1>
      <p style={{ color: "#6b7280", marginBottom: 20 }}>
        Enter a DOB, we’ll compute Life Path & Birth Day, fetch rules from SQLite, and generate 50 aligned numbers.
      </p>

      <div style={{
        display: "grid", gridTemplateColumns: "1fr auto",
        gap: 12, alignItems: "end", marginBottom: 24
      }}>
        <div>
          <label style={{ display: "block", fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
            Date of Birth
          </label>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            style={{ width: "100%", padding: 10, border: "1px solid #e5e7eb", borderRadius: 10 }}
          />
        </div>
        <button
          onClick={analyze}
          disabled={!dob || loading}
          style={{
            padding: "12px 18px", borderRadius: 12, border: "1px solid #111827",
            background: "#111827", color: "white", cursor: "pointer", minWidth: 160
          }}
        >
          {loading ? "Analyzing..." : "Generate 50 Numbers"}
        </button>
      </div>

      {error && <div style={{ color: "#b91c1c", marginBottom: 16 }}>{error}</div>}

      {data && (
        <>
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
            gap: 12, marginBottom: 16
          }}>
            <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
              <div style={{ fontSize: 12, color: "#6b7280" }}>Life Path</div>
              <div style={{ fontSize: 22 }}>{lifePath}</div>
              {!!rules && (
                <>
                  <div style={{ marginTop: 8 }}>{pill(`Best totals: ${asText(rules.best_totals)}`)}</div>
                  <div style={{ marginTop: 6 }}>{pill(`Neutral: ${asText(rules.neutral_totals)}`)}</div>
                  <div style={{ marginTop: 6 }}>{pill(`Avoid: ${asText(rules.avoid_totals)}`)}</div>
                </>
              )}
            </div>

            <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
              <div style={{ fontSize: 12, color: "#6b7280" }}>Birth Day</div>
              <div style={{ fontSize: 22 }}>{birthDay}</div>
              {!!rules && (
                <>
                  <div style={{ marginTop: 8 }}>{pill(`Prefixes: ${asText(rules.preferred_prefixes)}`)}</div>
                  <div style={{ marginTop: 6 }}>{pill(`Suffixes(best): ${asText(rules.best_suffixes)}`)}</div>
                </>
              )}
            </div>

            {/* Replaced the old free-text suggestion with the clean list */}
            <SuggestionBox rules={rules} />
          </div>

          <div style={{ overflow: "auto", border: "1px solid #e5e7eb", borderRadius: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead style={{ background: "#f9fafb" }}>
                <tr>
                  {["#", "Number", "Root", "Prefix", "Middle", "Suffix", "Score", "Verdict"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #e5e7eb" }}>{h}</th>
                  ))}
                </tr>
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
          <p style={{ color: "#6b7280", marginTop: 10 }}>
            * Numbers are generated to favor preferred prefixes/suffixes and friendly middles; then filtered/tweaked so their digital root matches your best/neutral totals.
          </p>
        </>
      )}
    </div>
  );
}
