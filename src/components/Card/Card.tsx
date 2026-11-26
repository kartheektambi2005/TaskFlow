import type { Card as CardType } from '../../types';
import styles from './Card.module.css';

interface CardProps {
  card: CardType;
}

const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' } as const;

export function Card({ card }: CardProps) {
  return (
    <article className={styles.card} data-card-id={card.id}>
      <div className={styles.top}>
        <span className={`${styles.priority} ${styles[card.priority]}`}>
          <span className="visually-hidden">Priority: </span>
          {PRIORITY_LABEL[card.priority]}
        </span>
      </div>
      <h3 className={styles.title}>{card.title}</h3>
      {card.description && <p className={styles.description}>{card.description}</p>}
      {card.labels.length > 0 && (
        <ul className={styles.labels} aria-label="Labels">
          {card.labels.map((label) => (
            <li key={label} className={styles.label}>
              {label}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
