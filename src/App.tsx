import { useCallback, useEffect, useMemo, useState } from 'react';
import { BoardProvider } from './state/BoardProvider';
import { useBoard } from './state/BoardContext';
import { actions } from './state/actions';
import { Board } from './components/Board/Board';
import { Toolbar } from './components/Toolbar/Toolbar';
import { Toast } from './components/Toast/Toast';
import { useDebounce } from './hooks/useDebounce';
import { useTheme } from './hooks/useTheme';
import type { Priority } from './types';
import { hasActiveFilters, matchesFilters, type Filters } from './utils/filter';
import styles from './App.module.css';

const SEARCH_DEBOUNCE_MS = 250;

export default function App() {
  return (
    <BoardProvider>
      <AppShell />
    </BoardProvider>
  );
}

function AppShell() {
  const { state, dispatch } = useBoard();
  const { theme, toggleTheme } = useTheme();

  const [search, setSearch] = useState('');
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const [label, setLabel] = useState<string | null>(null);

  // The input updates instantly; filtering waits until typing pauses.
  const query = useDebounce(search, SEARCH_DEBOUNCE_MS);
  const filters = useMemo<Filters>(
    () => ({ query, priorities, label }),
    [query, priorities, label],
  );
  const filtersActive = hasActiveFilters(filters) || search.trim() !== '';

  const visibleCount = useMemo(
    () => Object.values(state.board.cards).filter((card) => matchesFilters(card, filters)).length,
    [state.board.cards, filters],
  );

  const dismissNotice = useCallback(
    (id: number) => dispatch(actions.dismissNotice(id)),
    [dispatch],
  );
  const undo = useCallback(() => dispatch(actions.undo()), [dispatch]);

  // Ctrl+Z / Cmd+Z undoes the last delete or move while its toast is showing,
  // but never hijacks undo inside a text field.
  const canUndo = state.undo !== null;
  useEffect(() => {
    if (!canUndo) return;
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]');
      if (typing || event.shiftKey || event.key.toLowerCase() !== 'z') return;
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      undo();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, undo]);

  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#board">
        Skip to board
      </a>
      <Toolbar
        search={search}
        onSearchChange={setSearch}
        priorities={priorities}
        onTogglePriority={(priority) =>
          setPriorities((current) =>
            current.includes(priority)
              ? current.filter((p) => p !== priority)
              : [...current, priority],
          )
        }
        label={label}
        onLabelChange={setLabel}
        onClearFilters={() => {
          setSearch('');
          setPriorities([]);
          setLabel(null);
        }}
        filtersActive={filtersActive}
        visibleCount={visibleCount}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main id="board" className={styles.main} aria-label="Board" tabIndex={-1}>
        <Board filters={filters} />
      </main>
      <Toast notice={state.notice} onDismiss={dismissNotice} onUndo={undo} />
    </div>
  );
}
