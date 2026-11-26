import { describe, expect, it } from 'vitest';
import {
  collectLabels,
  filterCards,
  getBoardStats,
  hasActiveFilters,
  matchesFilters,
} from './filter';
import { EMPTY_FILTERS } from './filter';
import type { Board, Card } from '../types';

function card(overrides: Partial<Card> & { id: string }): Card {
  return {
    title: overrides.id,
    description: '',
    priority: 'medium',
    dueDate: null,
    labels: [],
    createdAt: 0,
    ...overrides,
  };
}

const login = card({
  id: 'login',
  title: 'Fix login form',
  labels: ['bug', 'auth'],
  priority: 'high',
});
const docs = card({
  id: 'docs',
  title: 'Write docs',
  description: 'API reference',
  priority: 'low',
});

describe('matchesFilters', () => {
  it('matches every card with empty filters', () => {
    expect(matchesFilters(login, EMPTY_FILTERS)).toBe(true);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it('searches title, description and labels case-insensitively', () => {
    expect(matchesFilters(login, { ...EMPTY_FILTERS, query: 'LOGIN' })).toBe(true);
    expect(matchesFilters(docs, { ...EMPTY_FILTERS, query: 'api' })).toBe(true);
    expect(matchesFilters(login, { ...EMPTY_FILTERS, query: 'auth' })).toBe(true);
  });

  it('requires every search word to match', () => {
    expect(matchesFilters(login, { ...EMPTY_FILTERS, query: 'fix bug' })).toBe(true);
    expect(matchesFilters(login, { ...EMPTY_FILTERS, query: 'fix docs' })).toBe(false);
  });

  it('filters by priority and label', () => {
    expect(filterCards([login, docs], { ...EMPTY_FILTERS, priorities: ['low'] })).toEqual([docs]);
    expect(filterCards([login, docs], { ...EMPTY_FILTERS, label: 'bug' })).toEqual([login]);
  });
});

describe('board stats', () => {
  const board: Board = {
    columns: [
      { id: 'todo', title: 'To Do', cardIds: ['late', 'soon'] },
      { id: 'done', title: 'Done', cardIds: ['finished'] },
    ],
    cards: {
      late: card({ id: 'late', dueDate: '2026-01-01', priority: 'high', labels: ['b', 'a'] }),
      soon: card({ id: 'soon', dueDate: '2026-12-31' }),
      finished: card({ id: 'finished', dueDate: '2026-01-01', labels: ['a'] }),
    },
  };

  it('counts cards and overdue cards, ignoring the Done column for overdue', () => {
    const stats = getBoardStats(board, '2026-06-01');
    expect(stats.total).toBe(3);
    expect(stats.overdue).toBe(1);
    expect(stats.highPriority).toBe(1);
    expect(stats.byColumn.todo).toEqual({ total: 2, overdue: 1 });
    expect(stats.byColumn.done).toEqual({ total: 1, overdue: 0 });
  });

  it('collects unique, sorted labels', () => {
    expect(collectLabels(board)).toEqual(['a', 'b']);
  });
});
