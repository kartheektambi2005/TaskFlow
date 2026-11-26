import { useMemo, useReducer, type ReactNode } from 'react';
import { boardReducer, createInitialState } from './boardReducer';
import { BoardContext } from './BoardContext';

export function BoardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(boardReducer, undefined, () => createInitialState());
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}
