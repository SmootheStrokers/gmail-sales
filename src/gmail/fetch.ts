import { getGmailClient } from "./client.js";
import { parseGmailMessage, type ParsedEmail } from "./parser.js";
import { buildLookbackQuery } from "./search.js";
import { config } from "../config.js";

export async function fetchEmails(options?: {
  query?: string;
  maxResults?: number;
}): Promise<ParsedEmail[]> {
  const gmail = await getGmailClient();
  const query = options?.query || buildLookbackQuery(config.agent.lookbackHours);
  const maxResults = options?.maxResults || config.agent.fetchLimit;

  const allMessages: ParsedEmail[] = [];
  let pageToken: string | undefined;

  while (allMessages.length < maxResults) {
    const res = await gmail.users.messages.list({
      userId: config.agent.gmailUser,
      q: query,
      maxResults: Math.min(maxResults - allMessages.length, 100),
      pageToken,
    });

    const messageIds = res.data.messages || [];
    if (messageIds.length === 0) break;

    // Fetch full message details
    const details = await Promise.all(
      messageIds.map((msg) =>
        gmail.users.messages.get({
          userId: config.agent.gmailUser,
          id: msg.id!,
          format: "full",
        })
      )
    );

    for (const detail of details) {
      allMessages.push(parseGmailMessage(detail.data));
    }

    pageToken = res.data.nextPageToken || undefined;
    if (!pageToken) break;
  }

  return allMessages.slice(0, maxResults);
}

export async function fetchEmailById(emailId: string): Promise<ParsedEmail> {
  const gmail = await getGmailClient();
  const res = await gmail.users.messages.get({
    userId: config.agent.gmailUser,
    id: emailId,
    format: "full",
  });
  return parseGmailMessage(res.data);
}
