import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "numerology.sqlite");

export const db = new Database(DB_PATH);

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS life_path_rules (
      life_path INTEGER PRIMARY KEY,
      best_totals TEXT,
      neutral_totals TEXT,
      avoid_totals TEXT,
      preferred_prefixes TEXT,
      neutral_prefixes TEXT,
      weak_prefixes TEXT,
      middle_prefer TEXT,
      middle_avoid TEXT,
      best_suffixes TEXT,
      good_suffixes TEXT,
      avoid_suffixes TEXT,
      suggestion TEXT,
      verdict_thresholds TEXT
    );
  `);
}
