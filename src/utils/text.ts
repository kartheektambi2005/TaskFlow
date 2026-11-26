/** Maximum lengths for user-entered text. Enforced in forms, the reducer and on import. */
export const LIMITS = {
  columnTitle: 60,
  cardTitle: 120,
  description: 2000,
  label: 24,
  maxLabels: 8,
  maxColumns: 20,
} as const;

/** Single-line text: collapse whitespace, trim and cap the length. */
export function cleanText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/** Multi-line text: normalise line endings, trim and cap the length. */
export function cleanMultiline(value: string, maxLength: number): string {
  return value.replace(/\r\n?/g, '\n').trim().slice(0, maxLength);
}
