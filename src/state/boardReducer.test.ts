import { describe, expect, it } from 'vitest';
import { boardReducer, createInitialState } from './boardReducer';
import type { AppState } from '../types';

function stateWithColumns(): AppState {
  return createInitialState({
    columns: [
      { id: 'a', title: 'A', cardIds: ['c1'] },
      { id: 'b', title: 'B', cardIds: [] },
    ],
    cards: {
      c1: {
        id: 'c1',
        title: 'Card',
        description: '',
        priority: 'low',
        dueDate: null,
        labels: [],
        createdAt: 0,
      },
    },
  });
}

describe('boardReducer: columns', () => {
  it('adds a column with a trimmed title', () => {
    const next = boardReducer(stateWithColumns(), {
      type: 'ADD_COLUMN',
      id: 'c',
      title: '  Review ',
    });
    expect(next.board.columns.map((c) => c.title)).toEqual(['A', 'B', 'Review']);
  });

  it('ignores a blank column title', () => {
    const state = stateWithColumns();
    expect(boardReducer(state, { type: 'ADD_COLUMN', id: 'c', title: '   ' })).toBe(state);
  });

  it('renames a column', () => {
    const next = boardReducer(stateWithColumns(), {
      type: 'RENAME_COLUMN',
      columnId: 'b',
      title: 'Blocked',
    });
    expect(next.board.columns[1]?.title).toBe('Blocked');
  });

  it('deletes a column and the cards inside it', () => {
    const next = boardReducer(stateWithColumns(), { type: 'DELETE_COLUMN', columnId: 'a' });
    expect(next.board.columns.map((c) => c.id)).toEqual(['b']);
    expect(next.board.cards).toEqual({});
  });
});
