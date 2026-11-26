import type { Board, Card, Priority } from '../types';
import { isDoneColumn } from './board';
import { isOverdue } from './date';

export interface Filters {
  query: string;
  /** Empty = all priorities. */
  priorities: Priority[];
  /** `null` = any label. */
  label: string | null;
}

export const EMPTY_FILTERS: Filters = { query: '', priorities: [], label: null };

export function hasActiveFilters(filters: Filters): boolean {
  return filters.query.trim() !== '' || filters.priorities.length > 0 || filters.label !== null;
}

/**
 * Every search word must appear somewhere in the card (title, description or labels),
 * case-insensitively. "fix login" matches a card titled "Login form" with the label "fix".
 */
export function matchesFilters(card: Card, filters: Filters): boolean {
  if (filters.priorities.length > 0 && !filters.priorities.includes(card.priority)) return false;
  if (filters.label !== null && !card.labels.includes(filters.label)) return false;

  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [card.title, card.description, ...card.labels].join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function filterCards(cards: readonly Card[], filters: Filters): Card[] {
  return hasActiveFilters(filters)
    ? cards.filter((card) => matchesFilters(card, filters))
    : [...cards];
}

/** All labels used on the board, sorted, for the label filter dropdown. */
export function collectLabels(board: Board): string[] {
  const labels = new Set<string>();
  for (const card of Object.values(board.cards)) card.labels.forEach((label) => labels.add(label));
  return [...labels].sort((a, b) => a.localeCompare(b));
}

export interface ColumnStats {
  total: number;
  overdue: number;
}

export interface BoardStats {
  total: number;
  overdue: number;
  highPriority: number;
  byColumn: Record<string, ColumnStats>;
}

/** Card counts per column and for the whole board. Cards in a "Done" column are never overdue. */
export function getBoardStats(board: Board, today: string): BoardStats {
  const stats: BoardStats = { total: 0, overdue: 0, highPriority: 0, byColumn: {} };
  for (const column of board.columns) {
    const tracksOverdue = !isDoneColumn(column.title);
    const columnStats: ColumnStats = { total: 0, overdue: 0 };
    for (const id of column.cardIds) {
      const card = board.cards[id];
      if (!card) continue;
      columnStats.total += 1;
      if (tracksOverdue && isOverdue(card.dueDate, today)) columnStats.overdue += 1;
      if (card.priority === 'high' && tracksOverdue) stats.highPriority += 1;
    }
    stats.byColumn[column.id] = columnStats;
    stats.total += columnStats.total;
    stats.overdue += columnStats.overdue;
  }
  return stats;
}
