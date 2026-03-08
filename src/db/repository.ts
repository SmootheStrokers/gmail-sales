import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { config } from "../config.js";
import { runMigrations } from "./migrations.js";
import type { ParsedEmail } from "../gmail/parser.js";
import type { EmailClassification } from "../ai/classifier.js";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  // Ensure data directory exists
  const dir = path.dirname(config.db.path);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(config.db.path);
  db.pragma("journal_mode = WAL");
  runMigrations(db);
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}

// --- Emails ---

export function isEmailProcessed(emailId: string): boolean {
  const row = getDb().prepare("SELECT 1 FROM emails WHERE id = ?").get(emailId);
  return !!row;
}

export function getProcessedEmailIds(ids: string[]): Set<string> {
  if (ids.length === 0) return new Set();
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id FROM emails WHERE id IN (${placeholders})`)
    .all(...ids) as { id: string }[];
  return new Set(rows.map((r) => r.id));
}

export function saveEmail(
  email: ParsedEmail,
  classification: EmailClassification,
  labelApplied: string
): void {
  getDb()
    .prepare(
      `INSERT OR REPLACE INTO emails
       (id, thread_id, from_address, subject, date, snippet, category, priority,
        action_required, sentiment, suggested_reply, tags, reasoning, processed_at, label_applied)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      email.id,
      email.threadId,
      email.from,
      email.subject,
      email.date,
      email.snippet,
      classification.category,
      classification.priority,
      classification.action_required ? 1 : 0,
      classification.sentiment,
      classification.suggested_reply,
      JSON.stringify(classification.tags),
      classification.reasoning,
      new Date().toISOString(),
      labelApplied
    );
}

export interface EmailRow {
  id: string;
  thread_id: string;
  from_address: string;
  subject: string;
  date: string;
  snippet: string;
  category: string;
  priority: number;
  action_required: number;
  sentiment: string;
  suggested_reply: string | null;
  tags: string;
  reasoning: string;
  processed_at: string;
  label_applied: string;
}

export function getEmails(options?: {
  category?: string;
  priorityMin?: number;
  limit?: number;
}): EmailRow[] {
  let query = "SELECT * FROM emails WHERE 1=1";
  const params: any[] = [];

  if (options?.category) {
    query += " AND category = ?";
    params.push(options.category);
  }
  if (options?.priorityMin) {
    query += " AND priority >= ?";
    params.push(options.priorityMin);
  }

  query += " ORDER BY priority DESC, date DESC";

  if (options?.limit) {
    query += " LIMIT ?";
    params.push(options.limit);
  }

  return getDb().prepare(query).all(...params) as EmailRow[];
}

export function getEmailById(id: string): EmailRow | undefined {
  return getDb().prepare("SELECT * FROM emails WHERE id = ?").get(id) as
    | EmailRow
    | undefined;
}

export function getTodayEmails(): EmailRow[] {
  const today = new Date().toISOString().split("T")[0];
  return getDb()
    .prepare(
      "SELECT * FROM emails WHERE processed_at >= ? ORDER BY priority DESC"
    )
    .all(today) as EmailRow[];
}

export function resetProcessedEmails(): number {
  const result = getDb().prepare("DELETE FROM emails").run();
  return result.changes;
}

// --- Runs ---

export function startRun(): number {
  const result = getDb()
    .prepare("INSERT INTO runs (started_at, status) VALUES (?, 'running')")
    .run(new Date().toISOString());
  return result.lastInsertRowid as number;
}

export function completeRun(
  runId: number,
  emailsProcessed: number,
  errors: number
): void {
  const status =
    errors === 0 ? "success" : emailsProcessed > 0 ? "partial" : "failed";
  getDb()
    .prepare(
      "UPDATE runs SET completed_at = ?, emails_processed = ?, errors = ?, status = ? WHERE id = ?"
    )
    .run(new Date().toISOString(), emailsProcessed, errors, status, runId);
}

export function getRecentRuns(limit = 10) {
  return getDb()
    .prepare("SELECT * FROM runs ORDER BY id DESC LIMIT ?")
    .all(limit);
}

// --- Digests ---

export function saveDigest(content: string, emailCount: number): void {
  getDb()
    .prepare(
      "INSERT INTO digests (generated_at, content, email_count) VALUES (?, ?, ?)"
    )
    .run(new Date().toISOString(), content, emailCount);
}

export function getLatestDigest() {
  return getDb()
    .prepare("SELECT * FROM digests ORDER BY id DESC LIMIT 1")
    .get() as { id: number; generated_at: string; content: string; email_count: number } | undefined;
}

// --- Stats ---

export function getStats() {
  const d = getDb();
  const today = new Date().toISOString().split("T")[0];

  const totalToday = (
    d.prepare("SELECT COUNT(*) as count FROM emails WHERE processed_at >= ?").get(today) as any
  ).count;

  const categories = d
    .prepare(
      "SELECT category, COUNT(*) as count FROM emails WHERE processed_at >= ? GROUP BY category"
    )
    .all(today) as { category: string; count: number }[];

  const avgPriority = (
    d.prepare("SELECT AVG(priority) as avg FROM emails WHERE processed_at >= ?").get(today) as any
  ).avg;

  const actionRequired = (
    d.prepare(
      "SELECT COUNT(*) as count FROM emails WHERE processed_at >= ? AND action_required = 1"
    ).get(today) as any
  ).count;

  const recentRuns = getRecentRuns(5);

  return {
    totalToday,
    categories,
    avgPriority: avgPriority ? Math.round(avgPriority * 10) / 10 : 0,
    actionRequired,
    recentRuns,
  };
}
