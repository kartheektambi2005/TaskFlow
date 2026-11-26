import { describe, expect, it } from 'vitest';
import { appReducer, createInitialState } from './boardReducer';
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

describe('appReducer: columns', () => {
  it('adds a column with a trimmed title', () => {
    const next = appReducer(stateWithColumns(), {
      type: 'ADD_COLUMN',
      id: 'c',
      title: '  Review ',
    });
    expect(next.board.columns.map((c) => c.title)).toEqual(['A', 'B', 'Review']);
  });

  it('ignores a blank column title', () => {
    const state = stateWithColumns();
    expect(appReducer(state, { type: 'ADD_COLUMN', id: 'c', title: '   ' })).toBe(state);
  });

  it('renames a column', () => {
    const next = appReducer(stateWithColumns(), {
      type: 'RENAME_COLUMN',
      columnId: 'b',
      title: 'Blocked',
    });
    expect(next.board.columns[1]?.title).toBe('Blocked');
  });

  it('deletes a column and the cards inside it', () => {
    const next = appReducer(stateWithColumns(), { type: 'DELETE_COLUMN', columnId: 'a' });
    expect(next.board.columns.map((c) => c.id)).toEqual(['b']);
    expect(next.board.cards).toEqual({});
  });
});

describe('appReducer: cards', () => {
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
    const next = appReducer(stateWithColumns(), {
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
    expect(appReducer(state, { type: 'ADD_CARD', columnId: 'zzz', card: newCard })).toBe(state);
    expect(
      appReducer(state, { type: 'ADD_CARD', columnId: 'a', card: { ...newCard, title: ' ' } }),
    ).toBe(state);
  });

  it('updates a card but keeps its id and createdAt', () => {
    const next = appReducer(stateWithColumns(), {
      type: 'UPDATE_CARD',
      cardId: 'c1',
      changes: { title: 'Edited', description: 'd', priority: 'medium', dueDate: null, labels: [] },
    });
    expect(next.board.cards.c1).toMatchObject({ id: 'c1', createdAt: 0, title: 'Edited' });
  });

  it('deletes a card from its column and the card map', () => {
    const next = appReducer(stateWithColumns(), { type: 'DELETE_CARD', cardId: 'c1' });
    expect(next.board.columns[0]?.cardIds).toEqual([]);
    expect(next.board.cards.c1).toBeUndefined();
  });
});

describe('appReducer: undo and notices', () => {
  it('lets a deleted card be undone', () => {
    const start = stateWithColumns();
    const deleted = appReducer(start, { type: 'DELETE_CARD', cardId: 'c1' });
    expect(deleted.notice).toMatchObject({ message: 'Deleted card "Card"', undoable: true });

    const undone = appReducer(deleted, { type: 'UNDO' });
    expect(undone.board).toBe(start.board);
    expect(undone.undo).toBeNull();
    expect(undone.notice?.message).toBe('Undone: Deleted card "Card"');
  });

  it('lets a move be undone', () => {
    const start = stateWithColumns();
    const moved = appReducer(start, {
      type: 'MOVE_CARD',
      cardId: 'c1',
      toColumnId: 'b',
      toIndex: 0,
    });
    expect(moved.notice?.message).toBe('Moved "Card" to B');
    expect(appReducer(moved, { type: 'UNDO' }).board).toBe(start.board);
  });

  it('clears the undo snapshot when another edit happens', () => {
    const deleted = appReducer(stateWithColumns(), { type: 'DELETE_COLUMN', columnId: 'b' });
    const edited = appReducer(deleted, { type: 'RENAME_COLUMN', columnId: 'a', title: 'Z' });
    expect(edited.undo).toBeNull();
    expect(appReducer(edited, { type: 'UNDO' })).toBe(edited);
  });

  it('drops the snapshot when its toast is dismissed', () => {
    const deleted = appReducer(stateWithColumns(), { type: 'DELETE_CARD', cardId: 'c1' });
    const dismissed = appReducer(deleted, { type: 'DISMISS_NOTICE', id: deleted.notice!.id });
    expect(dismissed.notice).toBeNull();
    expect(dismissed.undo).toBeNull();
  });

  it('ignores dismissing a notice that is no longer shown', () => {
    const state = appReducer(stateWithColumns(), { type: 'NOTIFY', message: 'Hi', tone: 'info' });
    expect(appReducer(state, { type: 'DISMISS_NOTICE', id: 999 })).toBe(state);
  });

  it('gives every notice a new id', () => {
    const one = appReducer(stateWithColumns(), { type: 'NOTIFY', message: 'a', tone: 'info' });
    const two = appReducer(one, { type: 'NOTIFY', message: 'a', tone: 'info' });
    expect(two.notice?.id).toBe((one.notice?.id ?? 0) + 1);
  });

  it('imports a valid board as an undoable change and rejects an invalid one', () => {
    const start = stateWithColumns();
    const board = { columns: [{ id: 'x', title: 'X', cardIds: [] }], cards: {} };
    const imported = appReducer(start, { type: 'IMPORT_BOARD', board });
    expect(imported.board).toEqual(board);
    expect(imported.notice).toMatchObject({ message: 'Imported board', undoable: true });

    const invalid = { columns: 'nope', cards: {} } as unknown as typeof board;
    expect(appReducer(start, { type: 'IMPORT_BOARD', board: invalid })).toBe(start);
  });
});
