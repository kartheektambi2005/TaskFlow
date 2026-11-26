import type { Action, AppState, Board, BoardAction, NoticeTone } from '../types';
import { cleanText, LIMITS } from '../utils/text';
import { createDefaultBoard } from '../utils/defaultBoard';
import { sanitizeCardInput } from '../utils/card';
import { findColumnOfCard, moveCard } from '../utils/board';
import { validateBoard } from '../utils/validate';

export function createInitialState(board: Board = createDefaultBoard()): AppState {
  return { board, undo: null, notice: null, noticeCount: 0 };
}

/**
 * Pure board transitions: same board + same action -> same result, which is what makes them
 * easy to unit test. Ids and timestamps come in on the action (see `actions.ts`), so this stays
 * deterministic. Returns the same `board` object when an action changes nothing.
 */
export function reduceBoard(board: Board, action: BoardAction): Board {
  switch (action.type) {
    case 'ADD_COLUMN': {
      const title = cleanText(action.title, LIMITS.columnTitle);
      if (!title || board.columns.length >= LIMITS.maxColumns) return board;
      return { ...board, columns: [...board.columns, { id: action.id, title, cardIds: [] }] };
    }

    case 'RENAME_COLUMN': {
      const title = cleanText(action.title, LIMITS.columnTitle);
      const column = board.columns.find((c) => c.id === action.columnId);
      if (!title || !column || column.title === title) return board;
      return {
        ...board,
        columns: board.columns.map((c) => (c.id === column.id ? { ...c, title } : c)),
      };
    }

    case 'DELETE_COLUMN': {
      const column = board.columns.find((c) => c.id === action.columnId);
      if (!column) return board;
      const cards = { ...board.cards };
      for (const cardId of column.cardIds) delete cards[cardId];
      return { columns: board.columns.filter((c) => c.id !== column.id), cards };
    }

    case 'ADD_CARD': {
      const input = sanitizeCardInput(action.card);
      const column = board.columns.find((c) => c.id === action.columnId);
      if (!input || !column || Object.hasOwn(board.cards, action.card.id)) return board;
      const card = { ...input, id: action.card.id, createdAt: action.card.createdAt };
      return {
        columns: board.columns.map((c) =>
          c.id === column.id ? { ...c, cardIds: [...c.cardIds, card.id] } : c,
        ),
        cards: { ...board.cards, [card.id]: card },
      };
    }

    case 'UPDATE_CARD': {
      const existing = board.cards[action.cardId];
      const changes = sanitizeCardInput(action.changes);
      if (!existing || !changes) return board;
      return { ...board, cards: { ...board.cards, [existing.id]: { ...existing, ...changes } } };
    }

    case 'DELETE_CARD': {
      if (!board.cards[action.cardId]) return board;
      const cards = { ...board.cards };
      delete cards[action.cardId];
      return {
        columns: board.columns.map((c) =>
          c.cardIds.includes(action.cardId)
            ? { ...c, cardIds: c.cardIds.filter((id) => id !== action.cardId) }
            : c,
        ),
        cards,
      };
    }

    case 'MOVE_CARD':
      return moveCard(board, action.cardId, action.toColumnId, action.toIndex);

    case 'IMPORT_BOARD': {
      // Defence in depth: the UI validates before dispatching, but the reducer never trusts it.
      const result = validateBoard(action.board);
      return result.ok ? result.board : board;
    }

    default: {
      // Exhaustiveness check: TypeScript errors here if an action type is not handled.
      const unhandled: never = action;
      return unhandled;
    }
  }
}

/**
 * Describes an undoable action for the toast, using the board *before* the change
 * (so a deleted card's title is still available). Returns null for actions that are not undoable.
 */
export function describeUndoable(board: Board, action: BoardAction): string | null {
  const quote = (text: string) => `"${text.length > 40 ? `${text.slice(0, 40)}…` : text}"`;
  switch (action.type) {
    case 'DELETE_CARD': {
      const card = board.cards[action.cardId];
      return card ? `Deleted card ${quote(card.title)}` : null;
    }
    case 'DELETE_COLUMN': {
      const column = board.columns.find((c) => c.id === action.columnId);
      return column ? `Deleted column ${quote(column.title)}` : null;
    }
    case 'MOVE_CARD': {
      const card = board.cards[action.cardId];
      const to = board.columns.find((c) => c.id === action.toColumnId);
      if (!card || !to) return null;
      const from = findColumnOfCard(board, card.id);
      return from?.id === to.id
        ? `Reordered ${quote(card.title)}`
        : `Moved ${quote(card.title)} to ${to.title}`;
    }
    case 'IMPORT_BOARD':
      return 'Imported board';
    default:
      return null;
  }
}

function withNotice(
  state: AppState,
  message: string,
  tone: NoticeTone,
  undoable = false,
): AppState {
  const id = state.noticeCount + 1;
  return { ...state, noticeCount: id, notice: { id, message, tone, undoable } };
}

/**
 * The app-level reducer used by `useReducer`.
 * - Board changes go through `reduceBoard`.
 * - Deletes, moves and imports keep a snapshot of the previous board so they can be undone.
 *   Any other board change clears that snapshot, so Undo can never wipe out newer edits.
 */
export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'NOTIFY':
      return withNotice(state, action.message, action.tone);

    case 'DISMISS_NOTICE': {
      if (state.notice?.id !== action.id) return state;
      // The Undo button disappears with its toast, so the snapshot goes with it.
      return { ...state, notice: null, undo: state.notice.undoable ? null : state.undo };
    }

    case 'UNDO': {
      if (!state.undo) return state;
      const reverted = { ...state, board: state.undo.previous, undo: null };
      return withNotice(reverted, `Undone: ${state.undo.label}`, 'info');
    }

    default: {
      const board = reduceBoard(state.board, action);
      if (board === state.board) return state;

      const label = describeUndoable(state.board, action);
      if (label === null) return { ...state, board, undo: null };

      const next = { ...state, board, undo: { previous: state.board, label } };
      return withNotice(next, label, action.type === 'IMPORT_BOARD' ? 'success' : 'info', true);
    }
  }
}
