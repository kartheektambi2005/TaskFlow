import type { Action, AppState, Board, BoardAction } from '../types';
import { cleanText, LIMITS } from '../utils/text';
import { createDefaultBoard } from '../utils/defaultBoard';
import { sanitizeCardInput } from '../utils/card';
import { moveCard } from '../utils/board';

export function createInitialState(board: Board = createDefaultBoard()): AppState {
  return { board, notice: null };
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

    default: {
      // Exhaustiveness check: TypeScript errors here if an action type is not handled.
      const unhandled: never = action;
      return unhandled;
    }
  }
}

/** The app-level reducer used by `useReducer`: board changes plus user notices. */
export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'NOTIFY':
      return { ...state, notice: action.notice };

    case 'DISMISS_NOTICE':
      return state.notice?.id === action.id ? { ...state, notice: null } : state;

    default: {
      const board = reduceBoard(state.board, action);
      return board === state.board ? state : { ...state, board };
    }
  }
}
