import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("bookit.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    price REAL NOT NULL
  )
`);

export default db;