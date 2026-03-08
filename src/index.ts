import { Command } from "commander";
import { runPipeline } from "./agent/pipeline.js";
import { startScheduler } from "./agent/scheduler.js";
import { startServer } from "./server/app.js";
import { generateDigest } from "./ai/digest.js";
import {
  getTodayEmails,
  resetProcessedEmails,
  getStats,
  saveDigest,
  closeDb,
} from "./db/repository.js";
import type { ClassifiedEmail } from "./ai/classifier.js";

const program = new Command();

program
  .name("gmail-sales-agent")
  .description("Intelligent Gmail agent for Client Sales Executives")
  .version("1.0.0");

program
  .command("run")
  .description("Run the agent pipeline once")
  .action(async () => {
    try {
      const result = await runPipeline();
      console.log(
        `\nDone. Processed ${result.processed} emails with ${result.errors} errors.`
      );
    } catch (err: any) {
      console.error("Failed:", err.message);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command("start")
  .description("Start the background scheduler")
  .action(async () => {
    console.log("[Agent] Starting scheduler + API server...\n");
    startServer();
    startScheduler();
    // Run once immediately
    await runPipeline();
  });

program
  .command("digest")
  .description("Generate today's email digest")
  .action(async () => {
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

      console.log(`Generating digest for ${classifiedEmails.length} emails...\n`);
      const content = await generateDigest(classifiedEmails);
      saveDigest(content, classifiedEmails.length);
      console.log(content);
    } catch (err: any) {
      console.error("Failed:", err.message);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command("dashboard")
  .description("Start the API server for the dashboard")
  .action(() => {
    startServer();
  });

program
  .command("reset")
  .description("Reset all processed email IDs (force reprocess)")
  .action(() => {
    const count = resetProcessedEmails();
    console.log(`Reset complete. Cleared ${count} processed emails.`);
    closeDb();
  });

program
  .command("stats")
  .description("Show stats for processed emails")
  .action(() => {
    const stats = getStats();
    console.log("\n=== Gmail Sales Agent Stats ===\n");
    console.log(`Emails processed today: ${stats.totalToday}`);
    console.log(`Average priority: ${stats.avgPriority}`);
    console.log(`Action required: ${stats.actionRequired}`);
    console.log("\nBy category:");
    for (const cat of stats.categories) {
      console.log(`  ${cat.category}: ${cat.count}`);
    }
    console.log("\nRecent runs:");
    for (const run of stats.recentRuns as any[]) {
      console.log(
        `  ${run.started_at} — ${run.status} (${run.emails_processed} emails, ${run.errors} errors)`
      );
    }
    closeDb();
  });

program.parse();
