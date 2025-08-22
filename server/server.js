import express from "express";
import cors from "cors";
import { db, initSchema } from "./db.js";
import { lifePathFromDOB, birthDayNumber } from "./util.js";
import { generateNumbersForRules, scoreNumber } from "./generator.js";

initSchema();
const app = express();
app.use(cors());
app.use(express.json());

function getRules(lp) {
  const row = db.prepare(`
    SELECT * FROM life_path_rules WHERE life_path = ?;
  `).get(lp);
  if (!row) throw new Error(`No rules found for Life Path ${lp}. Seed the DB first.`);
  return row;
}

app.get("/api/rules/:lp", (req, res) => {
  try {
    const lp = Number(req.params.lp);
    return res.json(getRules(lp));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post("/api/analyze", (req, res) => {
  try {
    const { dob, count = 50 } = req.body;
    if (!dob) return res.status(400).json({ error: "dob is required (ISO: YYYY-MM-DD)" });
    const lp = lifePathFromDOB(dob);
    const day = birthDayNumber(dob);
    const rules = getRules(lp);

    const generated = generateNumbersForRules(rules, count, true);

    return res.json({
      input: { dob, lifePath: lp, birthDay: day },
      rules,
      suggestions: rules.suggestion,
      generated
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
