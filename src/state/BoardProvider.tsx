import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { appReducer, createInitialState } from './boardReducer';
import { BoardContext } from './BoardContext';
import { actions } from './actions';
import { loadBoard, saveBoard, type LoadStatus } from './persistence';

const LOAD_MESSAGES: Partial<Record<LoadStatus, string>> = {
  corrupted:
    'Your saved board could not be read, so a fresh board was started. A backup of the old data was kept in this browser.',
  unavailable:
    'Browser storage is unavailable, so changes will not be saved after you close the tab.',
};

export function BoardProvider({ children }: { children: ReactNode }) {
  // Read localStorage exactly once, before the first render.
  const [initial] = useState(loadBoard);
  const [state, dispatch] = useReducer(appReducer, initial.board, createInitialState);
  const saveFailedRef = useRef(false);

  useEffect(() => {
    const message = LOAD_MESSAGES[initial.status];
    if (message) dispatch(actions.notify(message, 'error'));
  }, [initial.status]);

  // Persist on every board change. If saving fails, tell the user once rather than on every edit.
  useEffect(() => {
    if (initial.status === 'unavailable') return;
    const saved = saveBoard(state.board);
    if (!saved && !saveFailedRef.current) {
      saveFailedRef.current = true;
      dispatch(
        actions.notify(
          'Your changes could not be saved (browser storage is full or blocked).',
          'error',
        ),
      );
    }
    if (saved) saveFailedRef.current = false;
  }, [state.board, initial.status]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}
