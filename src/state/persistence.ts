import type { Board } from '../types';
import { createDefaultBoard } from '../utils/defaultBoard';
import { readStorage, safeJsonParse, writeStorage } from '../utils/storage';
import { createEnvelope, parseBoardEnvelope } from '../utils/validate';

export const BOARD_KEY = 'taskflow:board';
/** When stored data is unreadable it is copied here instead of being silently lost. */
export const BACKUP_KEY = 'taskflow:board-corrupted-backup';

export type LoadStatus = 'ok' | 'empty' | 'corrupted' | 'unavailable';

export interface LoadResult {
  board: Board;
  status: LoadStatus;
}

export function loadBoard(): LoadResult {
  const stored = readStorage(BOARD_KEY);
  if (!stored.ok) return { board: createDefaultBoard(), status: 'unavailable' };
  if (stored.value === null) return { board: createDefaultBoard(), status: 'empty' };

  const parsed = safeJsonParse(stored.value);
  const result = parsed.ok ? parseBoardEnvelope(parsed.value) : null;
  if (!result?.ok) {
    writeStorage(BACKUP_KEY, stored.value);
    return { board: createDefaultBoard(), status: 'corrupted' };
  }
  return { board: result.board, status: 'ok' };
}

export function saveBoard(board: Board): boolean {
  return writeStorage(BOARD_KEY, JSON.stringify(createEnvelope(board)));
}
