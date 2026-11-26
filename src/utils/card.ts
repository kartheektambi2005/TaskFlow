import { PRIORITIES, type CardInput, type Priority } from '../types';
import { isValidISODate } from './date';
import { cleanMultiline, cleanText, LIMITS } from './text';

export function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && (PRIORITIES as readonly string[]).includes(value);
}

/** Normalises one label: single-line, lower-case, capped length. */
export function cleanLabel(value: string): string {
  return cleanText(value, LIMITS.label).toLowerCase();
}

/** Cleans, de-duplicates and caps a list of labels. */
export function cleanLabels(labels: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const raw of labels) {
    const label = cleanLabel(raw);
    if (label) unique.add(label);
    if (unique.size >= LIMITS.maxLabels) break;
  }
  return [...unique];
}

/** Turns the comma-separated text from the form ("bug, ui") into a clean label list. */
export function parseLabels(raw: string): string[] {
  return cleanLabels(raw.split(','));
}

/**
 * Validates and normalises card input before it reaches state.
 * Returns `null` when the input cannot make a valid card (an empty title).
 */
export function sanitizeCardInput(input: CardInput): CardInput | null {
  const title = cleanText(input.title, LIMITS.cardTitle);
  if (!title) return null;
  return {
    title,
    description: cleanMultiline(input.description, LIMITS.description),
    priority: isPriority(input.priority) ? input.priority : 'medium',
    dueDate: input.dueDate && isValidISODate(input.dueDate) ? input.dueDate : null,
    labels: cleanLabels(input.labels),
  };
}
