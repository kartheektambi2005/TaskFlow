import type { Action } from '../types';
import { createId } from '../utils/id';

/** Action creators: the only place that generates ids or timestamps. */
export const actions = {
  addColumn: (title: string): Action => ({ type: 'ADD_COLUMN', id: createId('col'), title }),
  renameColumn: (columnId: string, title: string): Action => ({
    type: 'RENAME_COLUMN',
    columnId,
    title,
  }),
  deleteColumn: (columnId: string): Action => ({ type: 'DELETE_COLUMN', columnId }),
};
