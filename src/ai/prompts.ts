import type { ParsedEmail } from "../gmail/parser.js";
import type { ClassifiedEmail } from "./classifier.js";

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
