import { describe, it, expect } from "vitest";
import { parseGmailMessage } from "../src/gmail/parser.js";
import type { gmail_v1 } from "googleapis";

describe("parseGmailMessage", () => {
  it("extracts headers and snippet from a Gmail message", () => {
    const msg: gmail_v1.Schema$Message = {
      id: "abc123",
      threadId: "thread456",
      snippet: "Hey, just following up...",
      labelIds: ["INBOX", "UNREAD"],
      payload: {
        headers: [
          { name: "From", value: "john@example.com" },
          { name: "To", value: "me@mycompany.com" },
          { name: "Subject", value: "Follow up on proposal" },
          { name: "Date", value: "Mon, 15 Jan 2024 10:30:00 +0000" },
        ],
        body: {
          data: Buffer.from("Hello, just following up on the proposal we discussed.").toString("base64url"),
        },
      },
    };

    const parsed = parseGmailMessage(msg);

    expect(parsed.id).toBe("abc123");
    expect(parsed.threadId).toBe("thread456");
    expect(parsed.from).toBe("john@example.com");
    expect(parsed.to).toBe("me@mycompany.com");
    expect(parsed.subject).toBe("Follow up on proposal");
    expect(parsed.snippet).toBe("Hey, just following up...");
    expect(parsed.body).toContain("following up on the proposal");
    expect(parsed.labels).toEqual(["INBOX", "UNREAD"]);
  });

  it("handles multipart messages", () => {
    const msg: gmail_v1.Schema$Message = {
      id: "multi123",
      threadId: "thread789",
      snippet: "Multipart test",
      labelIds: [],
      payload: {
        headers: [
          { name: "From", value: "sender@test.com" },
          { name: "Subject", value: "Multipart" },
        ],
        parts: [
          {
            mimeType: "text/plain",
            body: {
              data: Buffer.from("Plain text body content").toString("base64url"),
            },
          },
          {
            mimeType: "text/html",
            body: {
              data: Buffer.from("<p>HTML body</p>").toString("base64url"),
            },
          },
        ],
      },
    };

    const parsed = parseGmailMessage(msg);
    expect(parsed.body).toBe("Plain text body content");
  });

  it("handles missing fields gracefully", () => {
    const msg: gmail_v1.Schema$Message = {
      id: "empty",
      threadId: "t_empty",
      payload: {},
    };

    const parsed = parseGmailMessage(msg);
    expect(parsed.id).toBe("empty");
    expect(parsed.from).toBe("");
    expect(parsed.subject).toBe("");
    expect(parsed.body).toBe("");
  });
});
