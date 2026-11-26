const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Formats a Date as a local `YYYY-MM-DD` string (not UTC, so "today" matches the user's clock). */
export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** True for a real calendar date in `YYYY-MM-DD` form (rejects e.g. 2025-02-30). */
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** ISO date strings sort lexicographically, so a plain string comparison is enough. */
export function isOverdue(dueDate: string | null, today: string): boolean {
  return dueDate !== null && dueDate < today;
}

/** Human-friendly date such as "Nov 28" (or "Nov 28, 2027" for other years). */
export function formatDueDate(iso: string, today: string): string {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  const sameYear = today.slice(0, 4) === iso.slice(0, 4);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}
