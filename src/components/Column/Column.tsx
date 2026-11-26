import { useId, useRef, useState, type FormEvent } from 'react';
import type { Card as CardType, Column as ColumnType } from '../../types';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import { LIMITS } from '../../utils/text';
import { isDoneColumn } from '../../utils/board';
import { Card } from '../Card/Card';
import { ConfirmDialog } from '../Dialog/ConfirmDialog';
import { Icon } from '../Icon/Icon';
import styles from './Column.module.css';

interface ColumnProps {
  column: ColumnType;
  cards: CardType[];
  today: string;
  onAddCard: (columnId: string) => void;
  onEditCard: (cardId: string) => void;
}

export function Column({ column, cards, today, onAddCard, onEditCard }: ColumnProps) {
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

  return (
    <section className={styles.column} aria-labelledby={headingId}>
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
          <h2 id={headingId} className={styles.title}>
            {column.title}
            <span className={styles.count} aria-label={`${cards.length} cards`}>
              {cards.length}
            </span>
          </h2>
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

      <ul className={styles.list}>
        {cards.map((card) => (
          <li key={card.id}>
            <Card
              card={card}
              today={today}
              trackOverdue={!isDoneColumn(column.title)}
              onEdit={onEditCard}
            />
          </li>
        ))}
      </ul>
      {cards.length === 0 && <p className={styles.empty}>No cards yet</p>}

      <button
        type="button"
        className={`btn btn-ghost ${styles.addCard}`}
        onClick={() => onAddCard(column.id)}
      >
        <Icon name="plus" size={16} /> Add card
        <span className="visually-hidden"> to {column.title}</span>
      </button>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete column?"
          message={
            cards.length > 0
              ? `"${column.title}" and its ${cards.length} card(s) will be deleted.`
              : `"${column.title}" will be deleted.`
          }
          confirmLabel="Delete column"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            dispatch(actions.deleteColumn(column.id));
          }}
        />
      )}
    </section>
  );
}
