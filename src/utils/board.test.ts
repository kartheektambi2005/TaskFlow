import { describe, expect, it } from 'vitest';
import { moveCard, reorder, visibleIndexToColumnIndex } from './board';
import { getDropIndex } from './dnd';
import type { Board, Card } from '../types';

function card(id: string): Card {
  return {
    id,
    title: id,
    description: '',
    priority: 'low',
    dueDate: null,
    labels: [],
    createdAt: 0,
  };
}

function makeBoard(): Board {
  return {
    columns: [
      { id: 'todo', title: 'To Do', cardIds: ['a', 'b', 'c'] },
      { id: 'done', title: 'Done', cardIds: ['d'] },
    ],
    cards: { a: card('a'), b: card('b'), c: card('c'), d: card('d') },
  };
}

const ids = (board: Board, columnId: string) =>
  board.columns.find((c) => c.id === columnId)?.cardIds;

describe('reorder', () => {
  it('moves an item without mutating the input', () => {
    const list = ['a', 'b', 'c'];
    expect(reorder(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(list).toEqual(['a', 'b', 'c']);
  });

  it('ignores an out-of-range source index', () => {
    expect(reorder(['a'], 5, 0)).toEqual(['a']);
  });
});

describe('moveCard', () => {
  it('moves a card to another column at the given index', () => {
    const next = moveCard(makeBoard(), 'a', 'done', 0);
    expect(ids(next, 'todo')).toEqual(['b', 'c']);
    expect(ids(next, 'done')).toEqual(['a', 'd']);
  });

  it('appends when the index is past the end', () => {
    expect(ids(moveCard(makeBoard(), 'a', 'done', 99), 'done')).toEqual(['d', 'a']);
  });

  it('reorders down within a column using display indexes', () => {
    // "Insert before c" (display index 2) moves a to between b and c.
    expect(ids(moveCard(makeBoard(), 'a', 'todo', 2), 'todo')).toEqual(['b', 'a', 'c']);
    // Display index 3 = after the last card.
    expect(ids(moveCard(makeBoard(), 'a', 'todo', 3), 'todo')).toEqual(['b', 'c', 'a']);
  });

  it('reorders up within a column', () => {
    expect(ids(moveCard(makeBoard(), 'c', 'todo', 0), 'todo')).toEqual(['c', 'a', 'b']);
  });

  it('returns the same board for a no-op or unknown ids', () => {
    const board = makeBoard();
    expect(moveCard(board, 'b', 'todo', 1)).toBe(board);
    expect(moveCard(board, 'b', 'todo', 2)).toBe(board); // directly below itself
    expect(moveCard(board, 'zzz', 'todo', 0)).toBe(board);
    expect(moveCard(board, 'a', 'nope', 0)).toBe(board);
  });
});

describe('visibleIndexToColumnIndex', () => {
  const all = ['a', 'b', 'c', 'd'];
  const visible = ['b', 'd'];

  it('maps "before a visible card" to that card\'s real index', () => {
    expect(visibleIndexToColumnIndex(all, visible, 0)).toBe(1);
    expect(visibleIndexToColumnIndex(all, visible, 1)).toBe(3);
  });

  it('maps "at the end" to just after the last visible card', () => {
    expect(visibleIndexToColumnIndex(['a', 'b', 'c'], ['a'], 1)).toBe(1);
  });

  it('falls back to the column end when nothing is visible', () => {
    expect(visibleIndexToColumnIndex(all, [], 0)).toBe(4);
  });
});

describe('getDropIndex', () => {
  it('returns the first card whose midpoint is below the pointer', () => {
    expect(getDropIndex([100, 200, 300], 50)).toBe(0);
    expect(getDropIndex([100, 200, 300], 150)).toBe(1);
    expect(getDropIndex([100, 200, 300], 350)).toBe(3);
    expect(getDropIndex([], 10)).toBe(0);
  });
});
