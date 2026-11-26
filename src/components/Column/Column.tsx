import { useId, useRef, useState, type FormEvent } from 'react';
import type { Card as CardType, Column as ColumnType } from '../../types';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import { LIMITS } from '../../utils/text';
import { isDoneColumn } from '../../utils/board';
import { focusLater } from '../../utils/focus';
import { Card } from '../Card/Card';
import { ConfirmDialog } from '../Dialog/ConfirmDialog';
import { Icon } from '../Icon/Icon';
import type { MoveMenuItem } from '../MoveMenu/MoveMenu';
import type { ColumnStats } from '../../utils/filter';
import type { CardDragProps, ColumnDropProps, DragState } from '../../hooks/useDragAndDrop';
import styles from './Column.module.css';

interface ColumnProps {
  column: ColumnType;
  /** The cards to render, in order (already filtered in phase 4). */
  cards: CardType[];
  stats: ColumnStats;
  /** True when search/filters hide some cards. */
  filtering: boolean;
  today: string;
  /** Every column, used to build the "Move to…" options. */
  allColumns: readonly Pick<ColumnType, 'id' | 'title'>[];
  dragState: DragState;
  dropProps: ColumnDropProps;
  getCardProps: (cardId: string) => CardDragProps;
  onAddCard: (columnId: string) => void;
  onEditCard: (cardId: string) => void;
  /** `index` is a display index among `cards` (see `moveCard` in utils/board.ts). */
  onMoveCard: (cardId: string, toColumnId: string, index: number) => void;
}

export function Column({
  column,
  cards,
  stats,
  filtering,
  today,
  allColumns,
  dragState,
  dropProps,
  getCardProps,
  onAddCard,
  onEditCard,
  onMoveCard,
}: ColumnProps) {
  const { dispatch } = useBoard();
  const headingId = useId();
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(column.title);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const renameButtonRef = useRef<HTMLButtonElement>(null);

  function startRename() {
    setDraftTitle(column.title);
    setIsRenaming(true);
  }

  function finishRename(save: boolean) {
    if (save && draftTitle.trim()) dispatch(actions.renameColumn(column.id, draftTitle));
    setIsRenaming(false);
    // Return focus to the button that started the edit (after React re-renders it).
    requestAnimationFrame(() => renameButtonRef.current?.focus());
  }

  function handleRenameSubmit(event: FormEvent) {
    event.preventDefault();
    finishRename(true);
  }

  const dropIndex =
    dragState.dropTarget?.columnId === column.id ? dragState.dropTarget.index : null;

  function buildMoveItems(card: CardType, index: number): MoveMenuItem[] {
    const items: MoveMenuItem[] = [];
    if (index > 0) {
      items.push({
        key: 'up',
        label: 'Move up',
        onSelect: () => onMoveCard(card.id, column.id, index - 1),
      });
    }
    if (index < cards.length - 1) {
      // Display index semantics: "insert before the card after my next neighbour".
      items.push({
        key: 'down',
        label: 'Move down',
        onSelect: () => onMoveCard(card.id, column.id, index + 2),
      });
    }
    for (const target of allColumns) {
      if (target.id === column.id) continue;
      items.push({
        key: target.id,
        label: `Move to ${target.title}`,
        onSelect: () => onMoveCard(card.id, target.id, Number.MAX_SAFE_INTEGER),
      });
    }
    return items;
  }

  return (
    <section
      className={`${styles.column} ${dropIndex !== null ? styles.dragOver : ''}`}
      aria-labelledby={headingId}
      {...dropProps}
    >
      <header className={styles.header}>
        {isRenaming ? (
          <form className={styles.renameForm} onSubmit={handleRenameSubmit}>
            <label className="visually-hidden" htmlFor={`${headingId}-input`}>
              Column name
            </label>
            <input
              id={`${headingId}-input`}
              className="input"
              value={draftTitle}
              maxLength={LIMITS.columnTitle}
              autoFocus
              onChange={(event) => setDraftTitle(event.target.value)}
              onBlur={() => finishRename(true)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  finishRename(false);
                }
              }}
            />
          </form>
        ) : (
          <div className={styles.title}>
            {/* The heading holds only the name, so the section is labelled "To Do", not "To Do 3". */}
            <h2 id={headingId} className={styles.name}>
              {column.title}
            </h2>
            <span className={styles.count}>
              <span aria-hidden="true">
                {filtering ? `${cards.length}/${stats.total}` : stats.total}
              </span>
              <span className="visually-hidden">
                {filtering
                  ? `${cards.length} of ${stats.total} cards shown`
                  : `${stats.total} cards`}
              </span>
            </span>
            {stats.overdue > 0 && <span className={styles.overdue}>{stats.overdue} overdue</span>}
          </div>
        )}

        {!isRenaming && (
          <div className={styles.headerActions}>
            <button
              ref={renameButtonRef}
              type="button"
              className="icon-btn"
              onClick={startRename}
              aria-label={`Rename column ${column.title}`}
            >
              <Icon name="edit" size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setConfirmingDelete(true)}
              aria-label={`Delete column ${column.title}`}
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        )}
      </header>

      <ul
        className={`${styles.list} ${dropIndex !== null && cards.length === 0 ? styles.dropEmpty : ''}`}
      >
        {cards.map((card, index) => {
          const classes = [
            styles.item,
            dragState.draggingId === card.id ? styles.dragging : '',
            dropIndex === index ? styles.dropBefore : '',
            dropIndex === cards.length && index === cards.length - 1 ? styles.dropAfter : '',
          ];
          return (
            <li key={card.id} className={classes.join(' ')} {...getCardProps(card.id)}>
              <Card
                card={card}
                today={today}
                trackOverdue={!isDoneColumn(column.title)}
                onEdit={onEditCard}
                moveItems={buildMoveItems(card, index)}
              />
            </li>
          );
        })}
      </ul>
      {cards.length === 0 && (
        <p className={styles.empty}>
          {filtering && stats.total > 0 ? 'No matching cards' : 'Drop cards here'}
        </p>
      )}

      <button
        type="button"
        className={`btn btn-ghost ${styles.addCard}`}
        data-add-card
        onClick={() => onAddCard(column.id)}
      >
        <Icon name="plus" size={16} /> Add card
        <span className="visually-hidden"> to {column.title}</span>
      </button>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete column?"
          message={
            stats.total > 0
              ? `"${column.title}" and its ${stats.total} card(s) will be deleted.`
              : `"${column.title}" will be deleted.`
          }
          confirmLabel="Delete column"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            dispatch(actions.deleteColumn(column.id));
            // The column (and the button that had focus) is gone; continue from "Add a column".
            focusLater('#new-column');
          }}
        />
      )}
    </section>
  );
}
