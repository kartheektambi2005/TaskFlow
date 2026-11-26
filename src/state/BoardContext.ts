import { createContext, useContext, type Dispatch } from 'react';
import type { Action, AppState } from '../types';

export interface BoardContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
}

export const BoardContext = createContext<BoardContextValue | null>(null);

export function useBoard(): BoardContextValue {
  const value = useContext(BoardContext);
  if (!value) throw new Error('useBoard must be used inside <BoardProvider>.');
  return value;
}
