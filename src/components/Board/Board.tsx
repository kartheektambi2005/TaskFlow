import { useState, type FormEvent } from 'react';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import type { Card } from '../../types';
import { LIMITS } from '../../utils/text';
import { Column } from '../Column/Column';
import { Icon } from '../Icon/Icon';
import styles from './Board.module.css';

export function Board() {
  const { state, dispatch } = useBoard();
  const { columns, cards } = state.board;
  const [newColumnTitle, setNewColumnTitle] = useState('');

  function handleAddColumn(event: FormEvent) {
    event.preventDefault();
    if (!newColumnTitle.trim()) return;
    dispatch(actions.addColumn(newColumnTitle));
    setNewColumnTitle('');
  }

  const canAddColumn = columns.length < LIMITS.maxColumns;

  return (
    <div className={styles.board}>
      {columns.map((column) => (
        <Column
          key={column.id}
          column={column}
          cards={column.cardIds
            .map((id) => cards[id])
            .filter((card): card is Card => card !== undefined)}
        />
      ))}

      {canAddColumn && (
        <form className={styles.addColumn} onSubmit={handleAddColumn}>
          <label htmlFor="new-column" className={styles.addLabel}>
            Add a column
          </label>
          <input
            id="new-column"
            className="input"
            placeholder="e.g. Review"
            value={newColumnTitle}
            maxLength={LIMITS.columnTitle}
            onChange={(event) => setNewColumnTitle(event.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!newColumnTitle.trim()}>
            <Icon name="plus" size={16} /> Add column
          </button>
        </form>
      )}
    </div>
  );
}
