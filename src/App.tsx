import { useCallback, useMemo, useState } from 'react';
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

  return (
    <div className={styles.app}>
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
      <main className={styles.main}>
        <h2 className="visually-hidden">Board</h2>
        <Board filters={filters} />
      </main>
      <Toast notice={state.notice} onDismiss={dismissNotice} />
    </div>
  );
}
