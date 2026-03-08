import { getGmailClient } from "./client.js";
import { config } from "../config.js";

const CATEGORY_TO_LABEL: Record<string, string> = {
  HOT_LEAD: "Sales/Hot Lead 🔥",
  EXISTING_CLIENT: "Sales/Client",
  FOLLOW_UP_NEEDED: "Sales/Follow Up",
  PROPOSAL_RESPONSE: "Sales/Proposal",
  MEETING_REQUEST: "Sales/Meeting",
  OBJECTION: "Sales/Objection",
  CLOSED_WON: "Sales/Closed Won ✅",
  CLOSED_LOST: "Sales/Closed Lost",
  INTERNAL: "Sales/Internal",
  MARKETING: "Sales/Marketing",
  SPAM_NOISE: "Sales/Noise",
  UNKNOWN: "Sales/Unsorted",
};

const SALES_LABELS = Object.values(CATEGORY_TO_LABEL);

// Cache label name -> ID mapping
let labelCache: Map<string, string> | null = null;

export function getLabelName(category: string): string {
  return CATEGORY_TO_LABEL[category] || "Sales/Unsorted";
}

async function loadLabelMap(): Promise<Map<string, string>> {
  if (labelCache) return labelCache;

  const gmail = await getGmailClient();
  const res = await gmail.users.labels.list({
    userId: config.agent.gmailUser,
  });

  labelCache = new Map();
  for (const label of res.data.labels || []) {
    if (label.name && label.id) {
      labelCache.set(label.name, label.id);
    }
  }
  return labelCache;
}

export async function ensureSalesLabels(): Promise<void> {
  const gmail = await getGmailClient();
  const existing = await loadLabelMap();

  for (const labelName of SALES_LABELS) {
    if (existing.has(labelName)) {
      console.log(`[Labels] Already exists: ${labelName}`);
      continue;
    }

    try {
      const res = await gmail.users.labels.create({
        userId: config.agent.gmailUser,
        requestBody: {
          name: labelName,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
        },
      });
      existing.set(labelName, res.data.id!);
      console.log(`[Labels] Created: ${labelName}`);
    } catch (err: any) {
      if (err.code === 409) {
        console.log(`[Labels] Already exists (conflict): ${labelName}`);
      } else {
        console.error(`[Labels] Failed to create ${labelName}:`, err.message);
      }
    }
  }

  // Reset cache so it's reloaded next time
  labelCache = null;
}

export async function applyLabel(
  emailId: string,
  category: string
): Promise<void> {
  const gmail = await getGmailClient();
  const labelName = getLabelName(category);
  const labels = await loadLabelMap();
  const labelId = labels.get(labelName);

  if (!labelId) {
    console.error(`[Labels] Label not found: ${labelName}. Run label setup.`);
    return;
  }

  await gmail.users.messages.modify({
    userId: config.agent.gmailUser,
    id: emailId,
    requestBody: {
      addLabelIds: [labelId],
    },
  });
}
