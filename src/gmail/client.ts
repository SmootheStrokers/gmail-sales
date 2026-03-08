import { google, gmail_v1 } from "googleapis";
import { getAuthenticatedClient } from "../auth/oauth.js";

let cachedClient: gmail_v1.Gmail | null = null;

export async function getGmailClient(): Promise<gmail_v1.Gmail> {
  if (cachedClient) return cachedClient;

  const auth = await getAuthenticatedClient();
  cachedClient = google.gmail({ version: "v1", auth });
  return cachedClient;
}

export function resetGmailClient(): void {
  cachedClient = null;
}
