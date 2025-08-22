import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { db, initSchema } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_PATH = path.join(__dirname, "data", "Numerology_Rules_DB.json");

initSchema();

if (!fs.existsSync(JSON_PATH)) {
  console.error("❌ Missing data/Numerology_Rules_DB.json — paste your JSON there.");
  process.exit(1);
}

const raw = fs.readFileSync(JSON_PATH, "utf-8");
const rules = JSON.parse(raw);

const upsert = db.prepare(`
  INSERT INTO life_path_rules (
    life_path, best_totals, neutral_totals, avoid_totals,
    preferred_prefixes, neutral_prefixes, weak_prefixes,
    middle_prefer, middle_avoid,
    best_suffixes, good_suffixes, avoid_suffixes,
    suggestion, verdict_thresholds
  ) VALUES (
    @life_path, @best_totals, @neutral_totals, @avoid_totals,
    @preferred_prefixes, @neutral_prefixes, @weak_prefixes,
    @middle_prefer, @middle_avoid,
    @best_suffixes, @good_suffixes, @avoid_suffixes,
    @suggestion, @verdict_thresholds
  )
  ON CONFLICT(life_path) DO UPDATE SET
    best_totals=excluded.best_totals,
    neutral_totals=excluded.neutral_totals,
    avoid_totals=excluded.avoid_totals,
    preferred_prefixes=excluded.preferred_prefixes,
    neutral_prefixes=excluded.neutral_prefixes,
    weak_prefixes=excluded.weak_prefixes,
    middle_prefer=excluded.middle_prefer,
    middle_avoid=excluded.middle_avoid,
    best_suffixes=excluded.best_suffixes,
    good_suffixes=excluded.good_suffixes,
    avoid_suffixes=excluded.avoid_suffixes,
    suggestion=excluded.suggestion,
    verdict_thresholds=excluded.verdict_thresholds
`);

const tx = db.transaction((rows) => {
  rows.forEach((r) => {
    upsert.run({
      life_path: r.life_path,
      best_totals: r.best_totals.join(","),
      neutral_totals: r.neutral_totals.join(","),
      avoid_totals: r.avoid_totals.join(","),
      preferred_prefixes: r.preferred_prefixes.join(","),
      neutral_prefixes: r.neutral_prefixes.join(","),
      weak_prefixes: r.weak_prefixes.join(","),
      middle_prefer: r.middle_prefer,
      middle_avoid: r.middle_avoid,
      best_suffixes: r.best_suffixes.join(","),
      good_suffixes: r.good_suffixes.join(","),
      avoid_suffixes: r.avoid_suffixes.join(","),
      suggestion: r.suggestion,
      verdict_thresholds: JSON.stringify(r.verdict_thresholds)
    });
  });
});

tx(rules);
console.log("✅ Seeded rules for Life Path 1–9.");
