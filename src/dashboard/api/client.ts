const API_BASE = "http://localhost:3001/api";

export interface EmailRow {
  id: string;
  thread_id: string;
  from_address: string;
  subject: string;
  date: string;
  snippet: string;
  category: string;
  priority: number;
  action_required: number;
  sentiment: string;
  suggested_reply: string | null;
  tags: string;
  reasoning: string;
  processed_at: string;
  label_applied: string;
}

export interface Stats {
  totalToday: number;
  categories: { category: string; count: number }[];
  avgPriority: number;
  actionRequired: number;
  recentRuns: any[];
}

export async function fetchEmails(params?: {
  category?: string;
  priority_min?: number;
  limit?: number;
}): Promise<EmailRow[]> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.priority_min) query.set("priority_min", String(params.priority_min));
  if (params?.limit) query.set("limit", String(params.limit));

  const res = await fetch(`${API_BASE}/emails?${query}`);
  return res.json();
}

export async function fetchEmailById(id: string): Promise<EmailRow> {
  const res = await fetch(`${API_BASE}/emails/${id}`);
  return res.json();
}

export async function fetchStats(): Promise<Stats> {
  const res = await fetch(`${API_BASE}/stats`);
  return res.json();
}

export async function generateDigest(): Promise<{ content: string; email_count: number }> {
  const res = await fetch(`${API_BASE}/digest`, { method: "POST" });
  return res.json();
}

export async function triggerRun(): Promise<{ success: boolean; processed: number; errors: number }> {
  const res = await fetch(`${API_BASE}/run`, { method: "POST" });
  return res.json();
}
