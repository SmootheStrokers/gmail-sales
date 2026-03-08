import { describe, it, expect, vi } from "vitest";

// Mock the config before importing classifier
vi.mock("../src/config.js", () => ({
  config: {
    anthropic: { apiKey: "test-key", model: "claude-sonnet-4-20250514" },
  },
}));

// Mock the Anthropic SDK
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = {
        create: vi.fn().mockResolvedValue({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                category: "HOT_LEAD",
                priority: 9,
                reasoning: "Inbound demo request with strong buying signals.",
                action_required: true,
                suggested_reply: "Thank you for your interest!",
                tags: ["demo", "inbound"],
                sentiment: "positive",
              }),
            },
          ],
        }),
      };
    },
  };
});

import { classifyEmail } from "../src/ai/classifier.js";
import type { ParsedEmail } from "../src/gmail/parser.js";

describe("classifyEmail", () => {
  it("returns a valid classification for a hot lead email", async () => {
    const email: ParsedEmail = {
      id: "test1",
      threadId: "t1",
      from: "ceo@bigcorp.com",
      to: "me@mycompany.com",
      subject: "Interested in your platform - demo request",
      date: "2024-01-15T10:00:00Z",
      snippet: "We are evaluating solutions and would love a demo...",
      body: "Hi, we are a 200-person company looking for a solution like yours. Can we schedule a demo this week?",
      labels: ["INBOX"],
    };

    const result = await classifyEmail(email);

    expect(result.category).toBe("HOT_LEAD");
    expect(result.priority).toBe(9);
    expect(result.action_required).toBe(true);
    expect(result.sentiment).toBe("positive");
    expect(result.tags).toContain("demo");
    expect(result.reasoning).toBeTruthy();
  });
});
