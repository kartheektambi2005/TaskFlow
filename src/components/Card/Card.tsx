import { useRef, useState } from 'react';
import type { Card as CardType } from '../../types';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import { formatDueDate, isOverdue } from '../../utils/date';
import { focusLater } from '../../utils/focus';
import { ConfirmDialog } from '../Dialog/ConfirmDialog';
import { Icon } from '../Icon/Icon';
import { MoveMenu, type MoveMenuItem } from '../MoveMenu/MoveMenu';
import styles from './Card.module.css';

interface CardProps {
  card: CardType;
  today: string;
  /** Overdue only matters for unfinished work, so the Done column turns it off. */
  trackOverdue: boolean;
  onEdit: (cardId: string) => void;
  moveItems: MoveMenuItem[];
}

const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' } as const;

export function Card({ card, today, trackOverdue, onEdit, moveItems }: CardProps) {
  const { dispatch } = useBoard();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const overdue = trackOverdue && isOverdue(card.dueDate, today);

  return (
    <article
      ref={articleRef}
      className={`${styles.card} ${overdue ? styles.overdue : ''}`}
      data-card-id={card.id}
    >
      <div className={styles.top}>
        <span className={`${styles.priority} ${styles[card.priority]}`}>
          <span className="visually-hidden">Priority: </span>
          {PRIORITY_LABEL[card.priority]}
        </span>
        <div className={styles.actions}>
          <MoveMenu cardTitle={card.title} items={moveItems} />
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(card.id)}
            aria-label={`Edit card ${card.title}`}
          >
            <Icon name="edit" size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setConfirmingDelete(true)}
            aria-label={`Delete card ${card.title}`}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>

      <h3 className={styles.title}>
        <button type="button" className={styles.titleButton} onClick={() => onEdit(card.id)}>
          {card.title}
        </button>
      </h3>
      {card.description && <p className={styles.description}>{card.description}</p>}

      {(card.dueDate || card.labels.length > 0) && (
        <div className={styles.meta}>
          {card.dueDate && (
            <span className={styles.due}>
              <Icon name="calendar" size={14} />
              <span className="visually-hidden">Due </span>
              {formatDueDate(card.dueDate, today)}
              {overdue && <strong className={styles.overdueTag}>Overdue</strong>}
            </span>
          )}
          {card.labels.length > 0 && (
            <ul className={styles.labels} aria-label="Labels">
              {card.labels.map((label) => (
                <li key={label} className={styles.label}>
                  {label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete card?"
          message={`"${card.title}" will be deleted.`}
          confirmLabel="Delete card"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            // Remember where to put focus before the card disappears: its column's Add card button.
            const column = articleRef.current?.closest('section');
            dispatch(actions.deleteCard(card.id));
            if (column) focusLater('[data-add-card]', column);
          }}
        />
      )}
    </article>
  );
}
