export function buildQuery(options: {
  after?: Date;
  before?: Date;
  from?: string;
  to?: string;
  subject?: string;
  label?: string;
  isUnread?: boolean;
  hasAttachment?: boolean;
  excludeCategory?: string[];
}): string {
  const parts: string[] = [];

  if (options.after) {
    parts.push(`after:${formatDateForQuery(options.after)}`);
  }
  if (options.before) {
    parts.push(`before:${formatDateForQuery(options.before)}`);
  }
  if (options.from) {
    parts.push(`from:${options.from}`);
  }
  if (options.to) {
    parts.push(`to:${options.to}`);
  }
  if (options.subject) {
    parts.push(`subject:(${options.subject})`);
  }
  if (options.label) {
    parts.push(`label:${options.label}`);
  }
  if (options.isUnread) {
    parts.push("is:unread");
  }
  if (options.hasAttachment) {
    parts.push("has:attachment");
  }
  if (options.excludeCategory) {
    for (const cat of options.excludeCategory) {
      parts.push(`-category:${cat}`);
    }
  }

  return parts.join(" ");
}

function formatDateForQuery(date: Date): string {
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}

export function buildLookbackQuery(hoursAgo: number): string {
  const after = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  return buildQuery({ after });
}
