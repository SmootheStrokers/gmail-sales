import { fetchEmails } from "../gmail/fetch.js";
import { classifyEmail } from "../ai/classifier.js";
import { applyLabel, getLabelName } from "../gmail/labels.js";
import { saveEmail, startRun, completeRun } from "../db/repository.js";
import { filterAlreadyProcessed } from "./deduplicator.js";

const CLASSIFY_DELAY_MS = 200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runPipeline(): Promise<{
  processed: number;
  errors: number;
}> {
  const runId = startRun();
  let processed = 0;
  let errors = 0;

  try {
    console.log("[Pipeline] Fetching emails...");
    const emails = await fetchEmails();
    console.log(`[Pipeline] Fetched ${emails.length} emails.`);

    const deduped = filterAlreadyProcessed(emails);
    console.log(`[Pipeline] ${deduped.length} new emails to process.`);

    for (const email of deduped) {
      try {
        console.log(
          `[Pipeline] Classifying: "${email.subject}" from ${email.from}`
        );
        const classification = await classifyEmail(email);

        console.log(
          `[Pipeline]   → ${classification.category} (priority: ${classification.priority})`
        );

        // Apply Gmail label
        const labelName = getLabelName(classification.category);
        try {
          await applyLabel(email.id, classification.category);
        } catch (labelErr: any) {
          console.error(
            `[Pipeline]   Label error: ${labelErr.message}`
          );
        }

        // Save to database
        saveEmail(email, classification, labelName);
        processed++;

        // Rate limit between Claude API calls
        if (deduped.indexOf(email) < deduped.length - 1) {
          await sleep(CLASSIFY_DELAY_MS);
        }
      } catch (err: any) {
        console.error(
          `[Pipeline] Error processing email ${email.id}: ${err.message}`
        );
        errors++;
      }
    }
  } catch (err: any) {
    console.error(`[Pipeline] Fatal error: ${err.message}`);
    errors++;
  }

  completeRun(runId, processed, errors);
  console.log(
    `[Pipeline] Complete. Processed: ${processed}, Errors: ${errors}`
  );
  return { processed, errors };
}
