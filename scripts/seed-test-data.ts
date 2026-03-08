import { getDb, closeDb } from "../src/db/repository.js";

const MOCK_EMAILS = [
  { id: "msg_001", thread_id: "t_001", from_address: "john@acmecorp.com", subject: "RE: Enterprise License Quote", date: "2024-01-15T10:30:00Z", snippet: "We've reviewed the proposal and would like to move forward...", category: "CLOSED_WON", priority: 10, action_required: 1, sentiment: "positive", suggested_reply: "Great news! I'll prepare the contract right away.", tags: '["contract","enterprise"]', reasoning: "Client confirms intent to purchase enterprise license." },
  { id: "msg_002", thread_id: "t_002", from_address: "sarah@bigretail.com", subject: "Demo Request - Your Platform", date: "2024-01-15T09:15:00Z", snippet: "We're evaluating solutions for our 500-person team and would love a demo...", category: "HOT_LEAD", priority: 9, action_required: 1, sentiment: "positive", suggested_reply: "Thank you for your interest! I'd love to schedule a demo.", tags: '["demo","enterprise","inbound"]', reasoning: "Inbound demo request from large company with clear buying intent." },
  { id: "msg_003", thread_id: "t_003", from_address: "mike@techstartup.io", subject: "Following up on our call", date: "2024-01-15T08:00:00Z", snippet: "Hey, just circling back on our conversation from last Tuesday...", category: "FOLLOW_UP_NEEDED", priority: 7, action_required: 1, sentiment: "neutral", suggested_reply: "Thanks for following up, Mike. Let me check on the status...", tags: '["follow-up","warm-lead"]', reasoning: "Prospect is following up on previous conversation; needs timely response." },
  { id: "msg_004", thread_id: "t_004", from_address: "lisa@currentclient.com", subject: "Issue with billing", date: "2024-01-15T11:00:00Z", snippet: "We noticed a discrepancy on our latest invoice...", category: "EXISTING_CLIENT", priority: 8, action_required: 1, sentiment: "negative", suggested_reply: "I apologize for the inconvenience. Let me look into this immediately.", tags: '["billing","urgent","client-issue"]', reasoning: "Existing client with billing concern requires immediate attention." },
  { id: "msg_005", thread_id: "t_005", from_address: "procurement@megacorp.com", subject: "RE: Proposal #4521", date: "2024-01-15T07:30:00Z", snippet: "Thank you for the proposal. We have a few questions about pricing...", category: "PROPOSAL_RESPONSE", priority: 8, action_required: 1, sentiment: "neutral", suggested_reply: "Happy to clarify our pricing. Which items would you like to discuss?", tags: '["proposal","pricing","negotiation"]', reasoning: "Active proposal response with pricing questions signals buying process." },
  { id: "msg_006", thread_id: "t_006", from_address: "calendar@google.com", subject: "Meeting: Q1 Pipeline Review", date: "2024-01-15T06:00:00Z", snippet: "You have a meeting tomorrow at 2:00 PM...", category: "MEETING_REQUEST", priority: 5, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '["calendar","internal"]', reasoning: "Calendar invite for internal meeting, no action needed." },
  { id: "msg_007", thread_id: "t_007", from_address: "cfo@prospect.com", subject: "RE: Your pricing is too high", date: "2024-01-15T14:00:00Z", snippet: "We've looked at competitor X and they offer similar features at 30% less...", category: "OBJECTION", priority: 8, action_required: 1, sentiment: "negative", suggested_reply: "I understand the concern. Let me walk you through the value differences...", tags: '["pricing","competitor","objection-handling"]', reasoning: "Pricing objection with competitor comparison; needs strategic response." },
  { id: "msg_008", thread_id: "t_008", from_address: "hr@prospect2.com", subject: "We've decided to go another direction", date: "2024-01-15T13:00:00Z", snippet: "After careful consideration, we've selected another vendor...", category: "CLOSED_LOST", priority: 4, action_required: 0, sentiment: "negative", suggested_reply: "Thank you for letting us know. May I ask what drove the decision?", tags: '["lost-deal","feedback"]', reasoning: "Deal lost to competitor; no immediate action but worth a graceful reply." },
  { id: "msg_009", thread_id: "t_009", from_address: "manager@mycompany.com", subject: "Update your forecast by EOD", date: "2024-01-15T12:00:00Z", snippet: "Please update the Q1 forecast spreadsheet before end of day...", category: "INTERNAL", priority: 6, action_required: 1, sentiment: "neutral", suggested_reply: null, tags: '["forecast","internal","deadline"]', reasoning: "Internal request from manager with EOD deadline." },
  { id: "msg_010", thread_id: "t_010", from_address: "news@marketingplatform.com", subject: "Top 10 Sales Tips for 2024", date: "2024-01-15T05:00:00Z", snippet: "Boost your sales with these proven strategies...", category: "MARKETING", priority: 1, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '["newsletter"]', reasoning: "Marketing newsletter, low priority." },
  { id: "msg_011", thread_id: "t_011", from_address: "random@spammer.com", subject: "URGENT: Claim your free gift", date: "2024-01-15T04:00:00Z", snippet: "You've been selected to receive...", category: "SPAM_NOISE", priority: 1, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '["spam"]', reasoning: "Obvious spam email." },
  { id: "msg_012", thread_id: "t_012", from_address: "ceo@hotlead.com", subject: "Need a solution ASAP", date: "2024-01-15T15:00:00Z", snippet: "Our current vendor is shutting down next month and we need a replacement urgently...", category: "HOT_LEAD", priority: 10, action_required: 1, sentiment: "positive", suggested_reply: "I can help! Let's schedule an urgent call to discuss your needs.", tags: '["urgent","inbound","high-value"]', reasoning: "Urgent inbound lead with immediate need and strong buying intent." },
  { id: "msg_013", thread_id: "t_013", from_address: "vp@enterprise.com", subject: "Can we schedule a call this week?", date: "2024-01-15T10:00:00Z", snippet: "I'd like to discuss expanding our current agreement...", category: "EXISTING_CLIENT", priority: 9, action_required: 1, sentiment: "positive", suggested_reply: "Absolutely! I have availability Thursday or Friday afternoon.", tags: '["upsell","expansion","client"]', reasoning: "Existing client interested in expanding — high revenue potential." },
  { id: "msg_014", thread_id: "t_014", from_address: "ops@mycompany.com", subject: "New CRM fields added", date: "2024-01-15T09:00:00Z", snippet: "We've added new required fields to the CRM...", category: "INTERNAL", priority: 3, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '["crm","ops"]', reasoning: "Internal FYI about CRM changes." },
  { id: "msg_015", thread_id: "t_015", from_address: "buyer@newclient.com", subject: "PO #78923 Attached", date: "2024-01-15T16:00:00Z", snippet: "Please find attached our purchase order...", category: "CLOSED_WON", priority: 10, action_required: 1, sentiment: "positive", suggested_reply: "Thank you! I'll process this PO immediately and send confirmation.", tags: '["purchase-order","closed","revenue"]', reasoning: "Purchase order received — confirmed sale." },
  { id: "msg_016", thread_id: "t_016", from_address: "assistant@prospect3.com", subject: "RE: Meeting reschedule", date: "2024-01-15T11:30:00Z", snippet: "Can we move the demo to next Wednesday at 3pm?", category: "MEETING_REQUEST", priority: 6, action_required: 1, sentiment: "neutral", suggested_reply: "Wednesday at 3pm works. I'll send an updated invite.", tags: '["reschedule","demo"]', reasoning: "Prospect requesting meeting reschedule — needs confirmation." },
  { id: "msg_017", thread_id: "t_017", from_address: "unknown@company.com", subject: "RE: FWD: Q4 Numbers", date: "2024-01-15T08:30:00Z", snippet: "See below for the updated numbers...", category: "UNKNOWN", priority: 3, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '[]', reasoning: "Forwarded thread without enough context to classify." },
  { id: "msg_018", thread_id: "t_018", from_address: "partner@reseller.com", subject: "Joint proposal for BigCo", date: "2024-01-15T13:30:00Z", snippet: "Let's put together a joint proposal for the BigCo opportunity...", category: "PROPOSAL_RESPONSE", priority: 7, action_required: 1, sentiment: "positive", suggested_reply: "Great idea! Let's align on scope and pricing this week.", tags: '["partner","proposal","collaboration"]', reasoning: "Partner outreach for joint deal — revenue opportunity." },
  { id: "msg_019", thread_id: "t_019", from_address: "sales-tool@vendor.com", subject: "Your trial expires in 3 days", date: "2024-01-15T07:00:00Z", snippet: "Don't lose access to your premium features...", category: "SPAM_NOISE", priority: 2, action_required: 0, sentiment: "neutral", suggested_reply: null, tags: '["vendor","trial"]', reasoning: "Vendor trial expiry notification — low relevance." },
  { id: "msg_020", thread_id: "t_020", from_address: "director@warmprospect.com", subject: "Interested but need board approval", date: "2024-01-15T14:30:00Z", snippet: "We love the product but need to get board sign-off first...", category: "FOLLOW_UP_NEEDED", priority: 7, action_required: 1, sentiment: "positive", suggested_reply: "Understood! Happy to provide any materials that would help the board review.", tags: '["board-approval","warm-lead","pipeline"]', reasoning: "Warm prospect with internal approval pending — needs nurturing." },
];

async function main() {
  console.log("[Seed] Inserting mock email data...\n");
  const db = getDb();

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO emails
    (id, thread_id, from_address, subject, date, snippet, category, priority,
     action_required, sentiment, suggested_reply, tags, reasoning, processed_at, label_applied)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const e of MOCK_EMAILS) {
    const labelMap: Record<string, string> = {
      HOT_LEAD: "Sales/Hot Lead 🔥", EXISTING_CLIENT: "Sales/Client",
      FOLLOW_UP_NEEDED: "Sales/Follow Up", PROPOSAL_RESPONSE: "Sales/Proposal",
      MEETING_REQUEST: "Sales/Meeting", OBJECTION: "Sales/Objection",
      CLOSED_WON: "Sales/Closed Won ✅", CLOSED_LOST: "Sales/Closed Lost",
      INTERNAL: "Sales/Internal", MARKETING: "Sales/Marketing",
      SPAM_NOISE: "Sales/Noise", UNKNOWN: "Sales/Unsorted",
    };
    stmt.run(
      e.id, e.thread_id, e.from_address, e.subject, e.date, e.snippet,
      e.category, e.priority, e.action_required, e.sentiment,
      e.suggested_reply || null, e.tags, e.reasoning,
      new Date().toISOString(), labelMap[e.category] || "Sales/Unsorted"
    );
    console.log(`  ✓ ${e.category.padEnd(18)} | ${e.subject}`);
  }

  console.log(`\n[Seed] Inserted ${MOCK_EMAILS.length} mock emails.`);
  closeDb();
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
