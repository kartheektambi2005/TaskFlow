// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { BACKUP_KEY, BOARD_KEY, loadBoard, saveBoard } from './persistence';
import { createDefaultBoard } from '../utils/defaultBoard';

describe('board persistence', () => {
  it('starts with the default board when nothing is saved', () => {
    expect(loadBoard().status).toBe('empty');
  });

  it('round-trips a saved board', () => {
    const board = createDefaultBoard(123);
    expect(saveBoard(board)).toBe(true);
    expect(JSON.parse(localStorage.getItem(BOARD_KEY) ?? '{}')).toMatchObject({
      app: 'taskflow',
      version: 1,
    });
    expect(loadBoard()).toEqual({ board, status: 'ok' });
  });

  it.each([
    ['broken JSON', '{"app":"taskflow",'],
    ['a wrong shape', '{"app":"taskflow","version":1,"board":{"columns":"x"}}'],
    ['an unknown app', '[1,2,3]'],
  ])('recovers from %s and keeps a backup', (_, raw) => {
    localStorage.setItem(BOARD_KEY, raw);
    const result = loadBoard();
    expect(result.status).toBe('corrupted');
    expect(result.board.columns).toHaveLength(3);
    expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);
  });

  it('reports unavailable storage instead of throwing', () => {
    const spy = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadBoard().status).toBe('unavailable');
    spy.mockRestore();
  });
});
