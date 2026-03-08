import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock config
vi.mock("../src/config.js", () => ({
  config: {
    anthropic: { apiKey: "test-key", model: "claude-sonnet-4-20250514" },
    agent: { gmailUser: "me", fetchLimit: 10, lookbackHours: 24 },
    db: { path: ":memory:" },
  },
}));

// Mock Gmail fetch
vi.mock("../src/gmail/fetch.js", () => ({
  fetchEmails: vi.fn().mockResolvedValue([
    {
      id: "pipe_001",
      threadId: "t_001",
      from: "lead@example.com",
      to: "me@test.com",
      subject: "Demo request",
      date: "2024-01-15T10:00:00Z",
      snippet: "We need a demo",
      body: "Please schedule a demo for our team of 50.",
      labels: ["INBOX"],
    },
  ]),
}));

// Mock Gmail labels
vi.mock("../src/gmail/labels.js", () => ({
  applyLabel: vi.fn().mockResolvedValue(undefined),
  getLabelName: vi.fn().mockReturnValue("Sales/Hot Lead 🔥"),
}));

// Mock classifier
vi.mock("../src/ai/classifier.js", () => ({
  classifyEmail: vi.fn().mockResolvedValue({
    category: "HOT_LEAD",
    priority: 9,
    reasoning: "Demo request from potential client.",
    action_required: true,
    suggested_reply: "Let's schedule a demo!",
    tags: ["demo"],
    sentiment: "positive",
  }),
}));

// Mock deduplicator
vi.mock("../src/agent/deduplicator.js", () => ({
  filterAlreadyProcessed: vi.fn((emails) => emails),
}));

// Mock DB operations
vi.mock("../src/db/repository.js", () => ({
  startRun: vi.fn().mockReturnValue(1),
  completeRun: vi.fn(),
  saveEmail: vi.fn(),
}));

import { runPipeline } from "../src/agent/pipeline.js";
import { classifyEmail } from "../src/ai/classifier.js";
import { applyLabel } from "../src/gmail/labels.js";
import { saveEmail } from "../src/db/repository.js";

describe("runPipeline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches, classifies, labels, and saves emails", async () => {
    const result = await runPipeline();

    expect(result.processed).toBe(1);
    expect(result.errors).toBe(0);
    expect(classifyEmail).toHaveBeenCalledOnce();
    expect(applyLabel).toHaveBeenCalledWith("pipe_001", "HOT_LEAD");
    expect(saveEmail).toHaveBeenCalledOnce();
  });
});
