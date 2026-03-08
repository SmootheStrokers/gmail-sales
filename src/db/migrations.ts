import Database from "better-sqlite3";
import { CREATE_EMAILS_TABLE, CREATE_RUNS_TABLE, CREATE_DIGESTS_TABLE } from "./schema.js";

export function runMigrations(db: Database.Database): void {
  db.exec(CREATE_EMAILS_TABLE);
  db.exec(CREATE_RUNS_TABLE);
  db.exec(CREATE_DIGESTS_TABLE);
  console.log("[DB] Migrations complete.");
}
