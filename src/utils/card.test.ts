import { describe, expect, it } from 'vitest';
import { parseLabels, sanitizeCardInput } from './card';
import { LIMITS } from './text';

describe('parseLabels', () => {
  it('splits, trims, lower-cases and de-duplicates', () => {
    expect(parseLabels(' Bug, ui ,bug,, UI ')).toEqual(['bug', 'ui']);
  });

  it('caps the number of labels', () => {
    const raw = Array.from({ length: 20 }, (_, i) => `l${i}`).join(',');
    expect(parseLabels(raw)).toHaveLength(LIMITS.maxLabels);
  });
});

describe('sanitizeCardInput', () => {
  const base = {
    title: 'Task',
    description: '',
    priority: 'low' as const,
    dueDate: null,
    labels: [],
  };

  it('rejects an empty title', () => {
    expect(sanitizeCardInput({ ...base, title: '   ' })).toBeNull();
  });

  it('trims text and caps lengths', () => {
    const result = sanitizeCardInput({
      ...base,
      title: `  ${'x'.repeat(500)}  `,
      description: '  hello\r\nworld  ',
    });
    expect(result?.title).toHaveLength(LIMITS.cardTitle);
    expect(result?.description).toBe('hello\nworld');
  });

  it('drops an invalid due date', () => {
    expect(sanitizeCardInput({ ...base, dueDate: '2025-02-30' })?.dueDate).toBeNull();
    expect(sanitizeCardInput({ ...base, dueDate: '2025-02-28' })?.dueDate).toBe('2025-02-28');
  });
});
