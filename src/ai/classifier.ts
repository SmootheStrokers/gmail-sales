// Uses Haiku for classification — fast and cheap for high-volume calls (~96/day).
// System prompt is cached via prompt-caching-2024-07-31 beta to cut ~90% of
// repeated input token costs since the system prompt is identical across all calls.
import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import type { ParsedEmail } from "../gmail/parser.js";
import {
  SYSTEM_CLASSIFICATION_PROMPT,
  buildClassificationUserPrompt,
} from "./prompts.js";
import { HAIKU_MODEL } from "./models.js";

export interface EmailClassification {
  category: string;
  priority: number;
  reasoning: string;
  action_required: boolean;
  suggested_reply: string | null;
  tags: string[];
  sentiment: "positive" | "neutral" | "negative";
}

export interface ClassifiedEmail {
  email: ParsedEmail;
  classification: EmailClassification;
}

const VALID_CATEGORIES = new Set([
  "HOT_LEAD",
  "EXISTING_CLIENT",
  "FOLLOW_UP_NEEDED",
  "PROPOSAL_RESPONSE",
  "MEETING_REQUEST",
  "OBJECTION",
  "CLOSED_WON",
  "CLOSED_LOST",
  "INTERNAL",
  "MARKETING",
  "SPAM_NOISE",
  "UNKNOWN",
]);

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }
  return client;
}

export async function classifyEmail(
  email: ParsedEmail
): Promise<EmailClassification> {
  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model: HAIKU_MODEL,
    max_tokens: 1000,
    system: [
      {
        type: "text",
        text: SYSTEM_CLASSIFICATION_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      { role: "user", content: buildClassificationUserPrompt(email) },
    ],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  try {
    const parsed = JSON.parse(text) as EmailClassification;
    return validateClassification(parsed);
  } catch {
    console.error(
      `[Classifier] Failed to parse response for email ${email.id}:`,
      text
    );
    return {
      category: "UNKNOWN",
      priority: 5,
      reasoning: "Classification failed — could not parse AI response.",
      action_required: false,
      suggested_reply: null,
      tags: [],
      sentiment: "neutral",
    };
  }
}

function validateClassification(
  raw: EmailClassification
): EmailClassification {
  return {
    category: VALID_CATEGORIES.has(raw.category) ? raw.category : "UNKNOWN",
    priority: Math.max(1, Math.min(10, Math.round(raw.priority || 5))),
    reasoning: raw.reasoning || "",
    action_required: Boolean(raw.action_required),
    suggested_reply: raw.suggested_reply || null,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    sentiment: ["positive", "neutral", "negative"].includes(raw.sentiment)
      ? raw.sentiment
      : "neutral",
  };
}
