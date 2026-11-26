import { useEffect, useState } from 'react';
import type { Notice } from '../../types';
import { Icon } from '../Icon/Icon';
import styles from './Toast.module.css';

interface ToastProps {
  notice: Notice | null;
  onDismiss: (id: number) => void;
  onUndo: () => void;
  /** How long the toast stays before hiding itself. Paused while hovered or focused. */
  durationMs?: number;
}

/**
 * The live region is always in the DOM (screen readers only announce changes to a region that
 * already exists); the toast content appears inside it.
 */
export function Toast({ notice, onDismiss, onUndo, durationMs = 8000 }: ToastProps) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!notice || paused) return;
    const timer = setTimeout(() => onDismiss(notice.id), durationMs);
    return () => clearTimeout(timer);
  }, [notice, paused, durationMs, onDismiss]);

  return (
    <div className={styles.region} role="status" aria-live="polite" aria-atomic="true">
      {notice && (
        <div
          key={notice.id}
          className={`${styles.toast} ${styles[notice.tone]}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <p className={styles.message}>{notice.message}</p>
          {notice.undoable && (
            <button type="button" className={styles.undo} onClick={onUndo}>
              <Icon name="undo" size={16} /> Undo
            </button>
          )}
          <button
            type="button"
            className={`icon-btn ${styles.close}`}
            onClick={() => onDismiss(notice.id)}
            aria-label="Dismiss notification"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
