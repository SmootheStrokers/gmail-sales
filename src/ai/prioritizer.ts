import type { ClassifiedEmail } from "./classifier.js";

export function sortByPriority(emails: ClassifiedEmail[]): ClassifiedEmail[] {
  return [...emails].sort(
    (a, b) => b.classification.priority - a.classification.priority
  );
}

export function filterActionRequired(
  emails: ClassifiedEmail[]
): ClassifiedEmail[] {
  return emails.filter((e) => e.classification.action_required);
}

export function filterByCategory(
  emails: ClassifiedEmail[],
  category: string
): ClassifiedEmail[] {
  return emails.filter((e) => e.classification.category === category);
}

export function filterByMinPriority(
  emails: ClassifiedEmail[],
  minPriority: number
): ClassifiedEmail[] {
  return emails.filter((e) => e.classification.priority >= minPriority);
}
