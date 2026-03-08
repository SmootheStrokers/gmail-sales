# Gmail Sales Agent — Claude Code Project Spec

## Project Overview

Build an intelligent Gmail agent for a **Client Sales Executive** that automatically reads, classifies, prioritizes, and organizes incoming emails using the Gmail API and Claude AI. The agent surfaces the most actionable emails first, applies smart labels, and generates a daily digest — all tailored to a sales workflow.

---

## Goals

- Connect securely to Gmail via OAuth 2.0
- Fetch, parse, and analyze emails using Claude (`claude-sonnet-4-20250514`)
- Classify emails into sales-specific categories
- Apply Gmail labels automatically
- Score and prioritize emails by urgency and revenue potential
- Generate a structured daily/weekly digest summary
- Expose a local web dashboard to review sorted emails
- Support CLI commands for manual triggers and configuration

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ (TypeScript) |
| Gmail Access | Google Gmail API v1 (via `googleapis`) |
| AI Engine | Anthropic Claude API (`@anthropic-ai/sdk`) |
| Auth | OAuth 2.0 with local token persistence |
| Dashboard | React + Vite (TypeScript) |
| Styling | Tailwind CSS |
| Database | SQLite via `better-sqlite3` (local cache) |
| Task Scheduling | `node-cron` |
| CLI | `commander` |
| Env Config | `dotenv` |
| Testing | Vitest |

---

## Folder Structure

```
gmail-sales-agent/
├── CLAUDE.md                    # This file
├── .env.example                 # Environment variable template
├── .gitignore
├── package.json
├── tsconfig.json
│
├── src/
│   ├── index.ts                 # Main entry point / CLI bootstrapper
│   ├── config.ts                # Loads and validates env variables
│   │
│   ├── auth/
│   │   ├── oauth.ts             # Google OAuth 2.0 flow
│   │   └── token-store.ts       # Persists & refreshes tokens (tokens.json)
│   │
│   ├── gmail/
│   │   ├── client.ts            # Initializes Gmail API client
│   │   ├── fetch.ts             # Fetches emails (with pagination)
│   │   ├── labels.ts            # Creates & applies Gmail labels
│   │   ├── parser.ts            # Parses raw Gmail message → clean object
│   │   └── search.ts            # Gmail query builder helpers
│   │
│   ├── ai/
│   │   ├── classifier.ts        # Sends email to Claude for classification
│   │   ├── prioritizer.ts       # Scores email urgency + revenue potential
│   │   ├── digest.ts            # Generates daily/weekly digest via Claude
│   │   └── prompts.ts           # All Claude system + user prompt templates
│   │
│   ├── agent/
│   │   ├── pipeline.ts          # Main orchestration: fetch → parse → classify → label
│   │   ├── scheduler.ts         # Cron schedule (e.g., every 15 min)
│   │   └── deduplicator.ts      # Skips already-processed email IDs
│   │
│   ├── db/
│   │   ├── schema.ts            # SQLite table definitions
│   │   ├── migrations.ts        # Run schema migrations on startup
│   │   └── repository.ts        # CRUD operations for emails, labels, runs
│   │
│   ├── dashboard/               # React frontend
│   │   ├── index.html
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── EmailTable.tsx
│   │   │   ├── CategoryFilter.tsx
│   │   │   ├── PriorityBadge.tsx
│   │   │   ├── DigestPanel.tsx
│   │   │   └── StatsBar.tsx
│   │   └── api/
│   │       └── client.ts        # Calls local Express API
│   │
│   └── server/
│       ├── app.ts               # Express API server
│       └── routes/
│           ├── emails.ts        # GET /api/emails, GET /api/emails/:id
│           ├── digest.ts        # GET /api/digest
│           └── run.ts           # POST /api/run (manual trigger)
│
├── scripts/
│   ├── setup-auth.ts            # First-time OAuth setup wizard
│   └── seed-test-data.ts        # Insert mock emails for dev testing
│
└── tests/
    ├── classifier.test.ts
    ├── parser.test.ts
    └── pipeline.test.ts
```

---

## Environment Variables (`.env`)

```env
# Anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3001/oauth/callback

# Agent Config
GMAIL_USER=me
FETCH_LIMIT=50                   # Emails per run
CRON_SCHEDULE="*/15 * * * *"     # Every 15 minutes
LOOKBACK_HOURS=24                # How far back to look on first run

# Server
API_PORT=3001
DASHBOARD_PORT=5173

# SQLite
DB_PATH=./data/agent.db
```

---

## Email Classification Schema

Claude will classify every email into **one primary category** and **optional secondary tags**.

### Primary Categories

| Category | Gmail Label | Description |
|---|---|---|
| `HOT_LEAD` | `Sales/Hot Lead 🔥` | Inbound interest, demo requests, RFQs |
| `EXISTING_CLIENT` | `Sales/Client` | Messages from current paying customers |
| `FOLLOW_UP_NEEDED` | `Sales/Follow Up` | Stale threads requiring a reply |
| `PROPOSAL_RESPONSE` | `Sales/Proposal` | Responses to sent quotes or proposals |
| `MEETING_REQUEST` | `Sales/Meeting` | Scheduling, calendar invites, calls |
| `OBJECTION` | `Sales/Objection` | Pricing concerns, competitor mentions |
| `CLOSED_WON` | `Sales/Closed Won ✅` | Signed contracts, POs, confirmations |
| `CLOSED_LOST` | `Sales/Closed Lost` | Rejections, cancellations |
| `INTERNAL` | `Sales/Internal` | Team, manager, ops emails |
| `MARKETING` | `Sales/Marketing` | Newsletters, campaigns to review |
| `SPAM_NOISE` | `Sales/Noise` | Cold outreach to you, irrelevant |
| `UNKNOWN` | `Sales/Unsorted` | Cannot confidently classify |

### Priority Score (1–10)

Claude also assigns a **priority score** based on:
- Urgency keywords ("today", "urgent", "deadline")
- Revenue signals (deal size, contract value, buying intent)
- Sender relationship (existing client > warm lead > cold)
- Time-sensitivity of the subject

---

## Claude AI Prompts

### Classification Prompt (`src/ai/prompts.ts`)

```typescript
export const SYSTEM_CLASSIFICATION_PROMPT = `
You are an AI assistant for a Client Sales Executive.
Your job is to classify incoming emails into structured sales categories.

Respond ONLY with a valid JSON object. No explanation, no markdown.

JSON schema:
{
  "category": "<PRIMARY_CATEGORY>",
  "priority": <1-10>,
  "reasoning": "<one sentence>",
  "action_required": <true|false>,
  "suggested_reply": "<optional short reply starter or null>",
  "tags": ["<optional secondary tags>"],
  "sentiment": "<positive|neutral|negative>"
}

Primary categories:
HOT_LEAD, EXISTING_CLIENT, FOLLOW_UP_NEEDED, PROPOSAL_RESPONSE,
MEETING_REQUEST, OBJECTION, CLOSED_WON, CLOSED_LOST, INTERNAL,
MARKETING, SPAM_NOISE, UNKNOWN
`;

export const buildClassificationUserPrompt = (email: ParsedEmail): string => `
Classify this email:

FROM: ${email.from}
SUBJECT: ${email.subject}
DATE: ${email.date}
SNIPPET: ${email.snippet}
BODY (first 1000 chars): ${email.body.slice(0, 1000)}
`;
```

### Digest Prompt

```typescript
export const buildDigestPrompt = (emails: ClassifiedEmail[]): string => `
You are summarizing today's email activity for a Client Sales Executive.

Here are today's classified emails (JSON array):
${JSON.stringify(emails, null, 2)}

Generate a structured daily digest with these sections:
1. 🔥 Urgent Actions (priority 8-10, action_required: true)
2. 📋 Pipeline Updates (proposals, meetings, closes)
3. 💬 Client Messages (existing clients)
4. 📌 Follow-ups Due (FOLLOW_UP_NEEDED)
5. 📊 Day Summary Stats

Keep the tone professional, concise, and actionable.
`;
```

---

## Core Pipeline Logic (`src/agent/pipeline.ts`)

```typescript
// Pseudocode — implement fully in TypeScript

async function runPipeline(): Promise<void> {
  const emails = await fetchUnprocessedEmails();         // Gmail API
  const parsed = emails.map(parseGmailMessage);          // Extract fields
  const deduped = filterAlreadyProcessed(parsed);        // Check SQLite
  
  for (const email of deduped) {
    const classification = await classifyEmail(email);   // Claude API
    await applyGmailLabel(email.id, classification.category);
    await saveToDatabase(email, classification);
  }
  
  await logRunCompletion(deduped.length);
}
```

---

## Gmail Label Setup

On first run (or via CLI), create these labels in Gmail:

```typescript
const SALES_LABELS = [
  "Sales/Hot Lead 🔥",
  "Sales/Client",
  "Sales/Follow Up",
  "Sales/Proposal",
  "Sales/Meeting",
  "Sales/Objection",
  "Sales/Closed Won ✅",
  "Sales/Closed Lost",
  "Sales/Internal",
  "Sales/Marketing",
  "Sales/Noise",
  "Sales/Unsorted",
];
```

Apply label colors using the Gmail API `labelListVisibility` and `messageListVisibility` settings.

---

## SQLite Database Schema

```sql
-- Processed emails cache
CREATE TABLE emails (
  id TEXT PRIMARY KEY,           -- Gmail message ID
  thread_id TEXT,
  from_address TEXT,
  subject TEXT,
  date TEXT,
  snippet TEXT,
  category TEXT,
  priority INTEGER,
  action_required INTEGER,       -- boolean (0/1)
  sentiment TEXT,
  suggested_reply TEXT,
  tags TEXT,                     -- JSON array as string
  reasoning TEXT,
  processed_at TEXT,             -- ISO timestamp
  label_applied TEXT
);

-- Agent run log
CREATE TABLE runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT,
  completed_at TEXT,
  emails_processed INTEGER,
  errors INTEGER,
  status TEXT                    -- 'success' | 'partial' | 'failed'
);
```

---

## Dashboard Features (`src/dashboard/`)

Build a React dashboard with the following views:

### 1. Inbox Overview (default view)
- Table of all classified emails
- Columns: Priority badge, Category tag, From, Subject, Date, Action Required
- Sortable by priority (default), date, category
- Click row to expand email detail + AI reasoning + suggested reply

### 2. Category Sidebar Filter
- Click any category label to filter the table
- Show count badge per category
- Highlight HOT_LEAD and FOLLOW_UP_NEEDED in red/orange

### 3. Daily Digest Panel
- "Generate Digest" button → POST `/api/digest`
- Renders formatted AI digest in a card layout
- Exportable as plain text

### 4. Stats Bar (top of page)
- Total emails processed today
- Breakdown donut chart: emails by category
- Average priority score
- Count of action_required emails

---

## CLI Commands (`src/index.ts`)

```bash
# First-time auth setup
npm run setup

# Run the agent once manually
npm run agent:run

# Start the scheduler (background cron)
npm run agent:start

# Generate today's digest
npm run digest

# Start the dashboard + API server
npm run dashboard

# Reset all processed email IDs (force reprocess)
npm run agent:reset

# Show stats for last 7 days
npm run stats
```

---

## API Endpoints (`src/server/`)

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/emails` | All classified emails (supports `?category=&priority_min=&limit=`) |
| `GET` | `/api/emails/:id` | Single email detail |
| `GET` | `/api/digest` | Latest digest or generate new one |
| `GET` | `/api/stats` | Category counts, avg priority, run history |
| `POST` | `/api/run` | Manually trigger the pipeline |
| `GET` | `/oauth/callback` | OAuth callback handler |

---

## Google Cloud Setup (Prerequisites)

Claude Code should guide the user through these steps or automate them:

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project: `gmail-sales-agent`
3. Enable the **Gmail API**
4. Create **OAuth 2.0 credentials** (Desktop or Web App)
5. Add `http://localhost:3001/oauth/callback` as an authorized redirect URI
6. Download `credentials.json` and place in project root
7. Run `npm run setup` to complete the OAuth flow and save `tokens.json`

---

## Rate Limiting & Safety

- **Gmail API**: Respect 250 quota units/second. Use exponential backoff on 429s.
- **Claude API**: Batch emails where possible. Add a 200ms delay between classification calls to avoid rate limits.
- **Deduplication**: Store processed email IDs in SQLite. Never re-classify already-processed emails unless forced.
- **Token refresh**: Auto-refresh OAuth tokens before expiry. If refresh fails, alert and pause the cron job.

---

## Error Handling

- Wrap all Gmail API calls in try/catch; log errors to `runs` table
- If Claude classification fails, mark email as `UNKNOWN` and continue
- Never crash the scheduler on a single email failure
- Log all errors with timestamps to `./logs/agent.log`

---

## Build & Run Instructions

```bash
# Install dependencies
npm install

# Copy env template
cp .env.example .env
# Fill in ANTHROPIC_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET

# First-time Google OAuth setup
npx ts-node scripts/setup-auth.ts

# Run the agent once
npx ts-node src/index.ts run

# Start dashboard (http://localhost:5173)
npm run dashboard

# Start background scheduler
npx ts-node src/index.ts start
```

---

## Testing Strategy

- **Unit tests** (`vitest`):
  - `parser.test.ts` — Gmail message parsing
  - `classifier.test.ts` — Mock Claude responses and validate schema
  - `pipeline.test.ts` — Full pipeline with mocked Gmail + Claude
- **Seed data**: `scripts/seed-test-data.ts` inserts 20 realistic mock emails across all categories
- **CI**: Add a GitHub Actions workflow to run `vitest` on push

---

## Future Enhancements (Post-MVP)

- **Auto-reply drafts**: For `HOT_LEAD` emails, auto-create a draft reply in Gmail using `suggested_reply`
- **CRM sync**: Push classified leads to Salesforce, HubSpot, or Pipedrive via API
- **Slack notifications**: Send Slack DM for priority 9–10 emails in real time
- **Multi-account support**: Support multiple Gmail accounts
- **Smart snooze**: Temporarily hide low-priority emails and resurface them later
- **Thread awareness**: Classify entire threads, not just individual messages
- **Voice digest**: Convert the daily digest to audio via ElevenLabs TTS

---

## Security Notes

- Never commit `tokens.json`, `credentials.json`, or `.env` to source control
- `.gitignore` must include: `.env`, `tokens.json`, `credentials.json`, `data/`, `logs/`
- OAuth scopes requested: `gmail.readonly`, `gmail.labels`, `gmail.modify` (only what's needed)
- All AI classification happens server-side; email content never leaves your machine except to Anthropic's API

---

*Generated for Claude Code — provide this file as context when starting the project.*