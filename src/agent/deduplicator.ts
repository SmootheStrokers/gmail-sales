import { getProcessedEmailIds } from "../db/repository.js";
import type { ParsedEmail } from "../gmail/parser.js";

export function filterAlreadyProcessed(
  emails: ParsedEmail[]
): ParsedEmail[] {
  if (emails.length === 0) return [];

  const ids = emails.map((e) => e.id);
  const processed = getProcessedEmailIds(ids);

  const fresh = emails.filter((e) => !processed.has(e.id));
  if (processed.size > 0) {
    console.log(
      `[Dedup] Skipped ${processed.size} already-processed emails.`
    );
  }
  return fresh;
}
