import { useId } from 'react';
import { PRIORITIES, type Priority } from '../../types';
import { useBoard } from '../../state/BoardContext';
import type { Theme } from '../../hooks/useTheme';
import { collectLabels, getBoardStats } from '../../utils/filter';
import { toLocalISODate } from '../../utils/date';
import { Icon } from '../Icon/Icon';
import { ImportExport } from './ImportExport';
import styles from './Toolbar.module.css';

interface ToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  priorities: Priority[];
  onTogglePriority: (priority: Priority) => void;
  label: string | null;
  onLabelChange: (label: string | null) => void;
  onClearFilters: () => void;
  filtersActive: boolean;
  visibleCount: number;
  theme: Theme;
  onToggleTheme: () => void;
}

const PRIORITY_TEXT: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export function Toolbar({
  search,
  onSearchChange,
  priorities,
  onTogglePriority,
  label,
  onLabelChange,
  onClearFilters,
  filtersActive,
  visibleCount,
  theme,
  onToggleTheme,
}: ToolbarProps) {
  const { board } = useBoard().state;
  const id = useId();
  const labels = collectLabels(board);
  // Keep a selected label visible in the dropdown even if no card uses it any more.
  if (label !== null && !labels.includes(label)) labels.unshift(label);
  const stats = getBoardStats(board, toLocalISODate(new Date()));

  return (
    <header className={styles.toolbar}>
      <div className={styles.brand}>
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
        <h1 className={styles.name}>TaskFlow</h1>
      </div>

      <div className={styles.actions}>
        <ImportExport />
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </div>

      <div className={styles.controls} role="search">
        <div className={styles.search}>
          <label htmlFor={`${id}-search`} className="visually-hidden">
            Search cards
          </label>
          <span className={styles.searchIcon}>
            <Icon name="search" size={16} />
          </span>
          <input
            id={`${id}-search`}
            type="search"
            className="input"
            placeholder="Search cards…"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <fieldset className={styles.priorities}>
          <legend className="visually-hidden">Filter by priority</legend>
          {PRIORITIES.map((priority) => (
            <button
              key={priority}
              type="button"
              className={`${styles.chip} ${styles[priority]}`}
              aria-pressed={priorities.includes(priority)}
              onClick={() => onTogglePriority(priority)}
            >
              {PRIORITY_TEXT[priority]}
            </button>
          ))}
        </fieldset>

        <div className={styles.labelFilter}>
          <label htmlFor={`${id}-label`} className="visually-hidden">
            Filter by label
          </label>
          <select
            id={`${id}-label`}
            className="input"
            value={label ?? ''}
            onChange={(event) => onLabelChange(event.target.value || null)}
          >
            <option value="">All labels</option>
            {labels.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {filtersActive && (
          <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>

      <dl className={styles.stats}>
        <div>
          <dt>Cards</dt>
          <dd>{stats.total}</dd>
        </div>
        <div className={stats.overdue > 0 ? styles.alert : undefined}>
          <dt>Overdue</dt>
          <dd>{stats.overdue}</dd>
        </div>
        <div>
          <dt>High priority</dt>
          <dd>{stats.highPriority}</dd>
        </div>
        {filtersActive && (
          <div>
            <dt>Showing</dt>
            <dd>
              {visibleCount} of {stats.total}
            </dd>
          </div>
        )}
      </dl>
    </header>
  );
}
