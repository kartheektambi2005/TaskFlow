export type Priority = 'low' | 'medium' | 'high';

export const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];

export interface Card {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  /** Local calendar date in `YYYY-MM-DD` format, or `null` when there is no due date. */
  dueDate: string | null;
  labels: string[];
  createdAt: number;
}

/** The editable fields of a card (everything the user types in the card form). */
export type CardInput = Omit<Card, 'id' | 'createdAt'>;

export interface Column {
  id: string;
  title: string;
  /** Card order lives here: the column owns the ordering, the card record owns the data. */
  cardIds: string[];
}

/** The persisted, exportable part of the app state. */
export interface Board {
  columns: Column[];
  cards: Record<string, Card>;
}

/** A short message for the user, shown in the toast. */
export interface Notice {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface AppState {
  board: Board;
  notice: Notice | null;
}

/** Actions that change the board itself. */
export type BoardAction =
  | { type: 'ADD_COLUMN'; id: string; title: string }
  | { type: 'RENAME_COLUMN'; columnId: string; title: string }
  | { type: 'DELETE_COLUMN'; columnId: string }
  | { type: 'ADD_CARD'; columnId: string; card: Card }
  | { type: 'UPDATE_CARD'; cardId: string; changes: CardInput }
  | { type: 'DELETE_CARD'; cardId: string }
  | { type: 'MOVE_CARD'; cardId: string; toColumnId: string; toIndex: number };

export type Action =
  BoardAction | { type: 'NOTIFY'; notice: Notice } | { type: 'DISMISS_NOTICE'; id: number };
