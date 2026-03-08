export const CREATE_EMAILS_TABLE = `
CREATE TABLE IF NOT EXISTS emails (
  id TEXT PRIMARY KEY,
  thread_id TEXT,
  from_address TEXT,
  subject TEXT,
  date TEXT,
  snippet TEXT,
  category TEXT,
  priority INTEGER,
  action_required INTEGER,
  sentiment TEXT,
  suggested_reply TEXT,
  tags TEXT,
  reasoning TEXT,
  processed_at TEXT,
  label_applied TEXT
)`;

export const CREATE_RUNS_TABLE = `
CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT,
  completed_at TEXT,
  emails_processed INTEGER,
  errors INTEGER,
  status TEXT
)`;

export const CREATE_DIGESTS_TABLE = `
CREATE TABLE IF NOT EXISTS digests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  generated_at TEXT,
  content TEXT,
  email_count INTEGER
)`;
