import cron from "node-cron";
import { config } from "../config.js";
import { runPipeline } from "./pipeline.js";

let task: cron.ScheduledTask | null = null;

export function startScheduler(): void {
  if (task) {
    console.log("[Scheduler] Already running.");
    return;
  }

  const schedule = config.agent.cronSchedule;
  if (!cron.validate(schedule)) {
    console.error(`[Scheduler] Invalid cron schedule: ${schedule}`);
    return;
  }

  console.log(`[Scheduler] Starting with schedule: ${schedule}`);
  task = cron.schedule(schedule, async () => {
    console.log(`\n[Scheduler] Triggered at ${new Date().toISOString()}`);
    try {
      await runPipeline();
    } catch (err: any) {
      console.error(`[Scheduler] Pipeline error: ${err.message}`);
    }
  });

  console.log("[Scheduler] Running. Press Ctrl+C to stop.");
}

export function stopScheduler(): void {
  if (task) {
    task.stop();
    task = null;
    console.log("[Scheduler] Stopped.");
  }
}
