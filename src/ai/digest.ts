// Uses Sonnet for digest generation — runs once daily, needs nuanced summarization.
// No prompt caching here: input changes every time and it only runs once per day.
import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import type { ClassifiedEmail } from "./classifier.js";
import { buildDigestPrompt } from "./prompts.js";
import { SONNET_MODEL } from "./models.js";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }
  return client;
}

export async function generateDigest(
  emails: ClassifiedEmail[]
): Promise<string> {
  if (emails.length === 0) {
    return "No emails to summarize for today.";
  }

  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model: SONNET_MODEL,
    max_tokens: 2048,
    messages: [{ role: "user", content: buildDigestPrompt(emails) }],
  });

  return response.content[0].type === "text"
    ? response.content[0].text
    : "Failed to generate digest.";
}
