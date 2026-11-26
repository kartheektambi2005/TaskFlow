import type { Action, CardInput, Notice } from '../types';
import { createId } from '../utils/id';

let noticeCounter = 0;

/** Action creators: the only place that generates ids or timestamps. */
export const actions = {
  addColumn: (title: string): Action => ({ type: 'ADD_COLUMN', id: createId('col'), title }),
  renameColumn: (columnId: string, title: string): Action => ({
    type: 'RENAME_COLUMN',
    columnId,
    title,
  }),
  deleteColumn: (columnId: string): Action => ({ type: 'DELETE_COLUMN', columnId }),

  addCard: (columnId: string, input: CardInput): Action => ({
    type: 'ADD_CARD',
    columnId,
    card: { ...input, id: createId('card'), createdAt: Date.now() },
  }),
  updateCard: (cardId: string, changes: CardInput): Action => ({
    type: 'UPDATE_CARD',
    cardId,
    changes,
  }),
  deleteCard: (cardId: string): Action => ({ type: 'DELETE_CARD', cardId }),
  moveCard: (cardId: string, toColumnId: string, toIndex: number): Action => ({
    type: 'MOVE_CARD',
    cardId,
    toColumnId,
    toIndex,
  }),

  notify: (message: string, tone: Notice['tone'] = 'info'): Action => ({
    type: 'NOTIFY',
    notice: { id: ++noticeCounter, message, tone },
  }),
  dismissNotice: (id: number): Action => ({ type: 'DISMISS_NOTICE', id }),
};
