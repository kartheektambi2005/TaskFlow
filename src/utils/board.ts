import type { Board, Card, Column } from '../types';

/** Cards in a column named "Done" are finished, so they are never counted as overdue. */
export function isDoneColumn(title: string): boolean {
  return title.trim().toLowerCase() === 'done';
}

/** Resolves a column's ordered card ids to card objects, skipping any dangling ids. */
export function getColumnCards(board: Board, column: Column): Card[] {
  return column.cardIds
    .map((id) => board.cards[id])
    .filter((card): card is Card => card !== undefined);
}

export function findColumnOfCard(board: Board, cardId: string): Column | undefined {
  return board.columns.find((column) => column.cardIds.includes(cardId));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Returns a new array with the item at `from` moved to `to`. The input is not mutated. */
export function reorder<T>(list: readonly T[], from: number, to: number): T[] {
  const result = [...list];
  if (from < 0 || from >= result.length) return result;
  const [item] = result.splice(from, 1) as [T];
  result.splice(clamp(to, 0, result.length), 0, item);
  return result;
}

/**
 * Moves a card to `toColumnId`.
 *
 * `toIndex` is an insertion point in the destination column *as it is currently displayed*:
 * "insert before the card that is now at `toIndex`" (or at the end when it equals the length).
 * That is exactly what a drop indicator shows, so drag-and-drop and the keyboard menu can both
 * call this without worrying about the card's own position. Returns the same board object when
 * nothing changes, so callers can cheaply detect a no-op.
 */
export function moveCard(board: Board, cardId: string, toColumnId: string, toIndex: number): Board {
  const from = findColumnOfCard(board, cardId);
  const to = board.columns.find((column) => column.id === toColumnId);
  if (!from || !to) return board;

  const fromIndex = from.cardIds.indexOf(cardId);

  if (from.id === to.id) {
    // Removing the card first shifts every later position up by one.
    const target = clamp(toIndex > fromIndex ? toIndex - 1 : toIndex, 0, from.cardIds.length - 1);
    if (target === fromIndex) return board;
    const cardIds = reorder(from.cardIds, fromIndex, target);
    return {
      ...board,
      columns: board.columns.map((c) => (c.id === from.id ? { ...c, cardIds } : c)),
    };
  }

  const sourceIds = from.cardIds.filter((id) => id !== cardId);
  const targetIds = [...to.cardIds];
  targetIds.splice(clamp(toIndex, 0, targetIds.length), 0, cardId);
  return {
    ...board,
    columns: board.columns.map((c) => {
      if (c.id === from.id) return { ...c, cardIds: sourceIds };
      if (c.id === to.id) return { ...c, cardIds: targetIds };
      return c;
    }),
  };
}

/**
 * Converts an insertion index among the *visible* (filtered) cards into an index in the full
 * column. Dropping before a visible card means "before that card" in the real order; dropping at
 * the end means "right after the last visible card".
 */
export function visibleIndexToColumnIndex(
  columnCardIds: readonly string[],
  visibleCardIds: readonly string[],
  visibleIndex: number,
): number {
  const before = visibleCardIds[visibleIndex];
  if (before !== undefined) return columnCardIds.indexOf(before);
  const last = visibleCardIds[visibleCardIds.length - 1];
  return last === undefined ? columnCardIds.length : columnCardIds.indexOf(last) + 1;
}
