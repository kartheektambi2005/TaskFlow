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

describe('boardReducer: cards', () => {
  const newCard = {
    id: 'c2',
    createdAt: 1,
    title: '  New card ',
    description: '',
    priority: 'high' as const,
    dueDate: null,
    labels: ['UI'],
  };

  it('adds a sanitized card to the end of a column', () => {
    const next = boardReducer(stateWithColumns(), {
      type: 'ADD_CARD',
      columnId: 'a',
      card: newCard,
    });
    expect(next.board.columns[0]?.cardIds).toEqual(['c1', 'c2']);
    expect(next.board.cards.c2?.title).toBe('New card');
    expect(next.board.cards.c2?.labels).toEqual(['ui']);
  });

  it('ignores a card for an unknown column or with an empty title', () => {
    const state = stateWithColumns();
    expect(boardReducer(state, { type: 'ADD_CARD', columnId: 'zzz', card: newCard })).toBe(state);
    expect(
      boardReducer(state, { type: 'ADD_CARD', columnId: 'a', card: { ...newCard, title: ' ' } }),
    ).toBe(state);
  });

  it('updates a card but keeps its id and createdAt', () => {
    const next = boardReducer(stateWithColumns(), {
      type: 'UPDATE_CARD',
      cardId: 'c1',
      changes: { title: 'Edited', description: 'd', priority: 'medium', dueDate: null, labels: [] },
    });
    expect(next.board.cards.c1).toMatchObject({ id: 'c1', createdAt: 0, title: 'Edited' });
  });

  it('deletes a card from its column and the card map', () => {
    const next = boardReducer(stateWithColumns(), { type: 'DELETE_CARD', cardId: 'c1' });
    expect(next.board.columns[0]?.cardIds).toEqual([]);
    expect(next.board.cards.c1).toBeUndefined();
  });
});
