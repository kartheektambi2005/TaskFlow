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
