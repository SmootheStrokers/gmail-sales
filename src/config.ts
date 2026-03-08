import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

function lazy(key: string): string {
  return process.env[key] || "";
}

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env variable: ${key}`);
  return val;
}

function optional(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  anthropic: {
    get apiKey() { return required("ANTHROPIC_API_KEY"); },
    model: "claude-sonnet-4-20250514" as const,
  },
  google: {
    get clientId() { return required("GOOGLE_CLIENT_ID"); },
    get clientSecret() { return required("GOOGLE_CLIENT_SECRET"); },
    redirectUri: optional(
      "GOOGLE_REDIRECT_URI",
      "http://localhost:3001/oauth/callback"
    ),
  },
  agent: {
    gmailUser: optional("GMAIL_USER", "me"),
    fetchLimit: parseInt(optional("FETCH_LIMIT", "50"), 10),
    cronSchedule: optional("CRON_SCHEDULE", "*/15 * * * *"),
    lookbackHours: parseInt(optional("LOOKBACK_HOURS", "24"), 10),
  },
  server: {
    apiPort: parseInt(optional("API_PORT", "3001"), 10),
    dashboardPort: parseInt(optional("DASHBOARD_PORT", "5173"), 10),
  },
  db: {
    path: path.resolve(PROJECT_ROOT, optional("DB_PATH", "./data/agent.db")),
  },
  paths: {
    root: PROJECT_ROOT,
    tokens: path.resolve(PROJECT_ROOT, "tokens.json"),
    credentials: path.resolve(PROJECT_ROOT, "credentials.json"),
    logs: path.resolve(PROJECT_ROOT, "logs"),
  },
};
