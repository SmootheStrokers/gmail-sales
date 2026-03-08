import { Router } from "express";
import { getTodayEmails, saveDigest, getLatestDigest } from "../../db/repository.js";
import { generateDigest } from "../../ai/digest.js";
import type { ClassifiedEmail } from "../../ai/classifier.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    // Check for existing digest first
    const existing = getLatestDigest();
    if (existing) {
      res.json(existing);
      return;
    }
    res.json({ content: "No digest generated yet. POST to generate one." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (_req, res) => {
  try {
    const rows = getTodayEmails();
    const classifiedEmails: ClassifiedEmail[] = rows.map((row) => ({
      email: {
        id: row.id,
        threadId: row.thread_id,
        from: row.from_address,
        to: "",
        subject: row.subject,
        date: row.date,
        snippet: row.snippet,
        body: "",
        labels: [],
      },
      classification: {
        category: row.category,
        priority: row.priority,
        reasoning: row.reasoning,
        action_required: row.action_required === 1,
        suggested_reply: row.suggested_reply,
        tags: JSON.parse(row.tags || "[]"),
        sentiment: row.sentiment as "positive" | "neutral" | "negative",
      },
    }));

    const content = await generateDigest(classifiedEmails);
    saveDigest(content, rows.length);
    res.json({ content, email_count: rows.length, generated_at: new Date().toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
