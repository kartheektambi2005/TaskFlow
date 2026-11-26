import { useState, type FormEvent } from 'react';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import type { CardInput } from '../../types';
import { findColumnOfCard, getColumnCards, visibleIndexToColumnIndex } from '../../utils/board';
import { focusCardControl } from '../../utils/focus';
import { filterCards, getBoardStats, hasActiveFilters, type Filters } from '../../utils/filter';
import { useDragAndDrop } from '../../hooks/useDragAndDrop';
import { toLocalISODate } from '../../utils/date';
import { LIMITS } from '../../utils/text';
import { CardModal } from '../CardModal/CardModal';
import { Column } from '../Column/Column';
import { Icon } from '../Icon/Icon';
import styles from './Board.module.css';

/** Which card form is open: creating a card in a column, or editing an existing card. */
type Editor = { mode: 'create'; columnId: string } | { mode: 'edit'; cardId: string } | null;

interface BoardProps {
  filters: Filters;
}

export function Board({ filters }: BoardProps) {
  const { state, dispatch } = useBoard();
  const { board } = state;
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [editor, setEditor] = useState<Editor>(null);
  const today = toLocalISODate(new Date());

  function handleAddColumn(event: FormEvent) {
    event.preventDefault();
    if (!newColumnTitle.trim()) return;
    dispatch(actions.addColumn(newColumnTitle));
    setNewColumnTitle('');
  }

  function handleSave(input: CardInput) {
    if (!editor) return;
    if (editor.mode === 'create') dispatch(actions.addCard(editor.columnId, input));
    else dispatch(actions.updateCard(editor.cardId, input));
    setEditor(null);
  }

  // Filtering never changes the stored order; it only decides which cards are rendered.
  const visibleCards = new Map(
    board.columns.map((column) => [column.id, filterCards(getColumnCards(board, column), filters)]),
  );
  const stats = getBoardStats(board, today);
  const filtering = hasActiveFilters(filters);

  /** Shared by drag-and-drop and the keyboard Move menu. `displayIndex` is among visible cards. */
  function moveCardTo(cardId: string, toColumnId: string, displayIndex: number) {
    const column = board.columns.find((c) => c.id === toColumnId);
    if (!column) return;
    const visibleIds = (visibleCards.get(toColumnId) ?? []).map((card) => card.id);
    const index = visibleIndexToColumnIndex(column.cardIds, visibleIds, displayIndex);
    dispatch(actions.moveCard(cardId, toColumnId, index));
  }

  const { dragState, getCardProps, getColumnProps } = useDragAndDrop((cardId, target) =>
    moveCardTo(cardId, target.columnId, target.index),
  );

  const columnOptions = board.columns.map(({ id, title }) => ({ id, title }));

  return (
    <div className={styles.board}>
      {board.columns.map((column) => (
        <Column
          key={column.id}
          column={column}
          cards={visibleCards.get(column.id) ?? []}
          stats={stats.byColumn[column.id] ?? { total: 0, overdue: 0 }}
          filtering={filtering}
          today={today}
          allColumns={columnOptions}
          dragState={dragState}
          dropProps={getColumnProps(column.id)}
          getCardProps={getCardProps}
          onAddCard={(columnId) => setEditor({ mode: 'create', columnId })}
          onEditCard={(cardId) => setEditor({ mode: 'edit', cardId })}
          onMoveCard={(cardId, toColumnId, index) => {
            moveCardTo(cardId, toColumnId, index);
            focusCardControl(cardId);
          }}
        />
      ))}

      {board.columns.length < LIMITS.maxColumns && (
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

      {editor && (
        <EditorModal editor={editor} onSave={handleSave} onClose={() => setEditor(null)} />
      )}
    </div>
  );
}

function EditorModal({
  editor,
  onSave,
  onClose,
}: {
  editor: NonNullable<Editor>;
  onSave: (input: CardInput) => void;
  onClose: () => void;
}) {
  const { board } = useBoard().state;

  if (editor.mode === 'create') {
    const column = board.columns.find((c) => c.id === editor.columnId);
    if (!column) return null;
    return <CardModal mode="create" columnTitle={column.title} onSave={onSave} onClose={onClose} />;
  }

  const card = board.cards[editor.cardId];
  if (!card) return null;
  return (
    <CardModal
      mode="edit"
      initial={card}
      columnTitle={findColumnOfCard(board, card.id)?.title ?? ''}
      onSave={onSave}
      onClose={onClose}
    />
  );
}
