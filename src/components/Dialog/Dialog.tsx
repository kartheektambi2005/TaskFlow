import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { Icon } from '../Icon/Icon';
import styles from './Dialog.module.css';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  size?: 'small' | 'medium';
  /** Use `alertdialog` for confirmations that need an explicit answer. */
  role?: 'dialog' | 'alertdialog';
  descriptionId?: string;
}

export function Dialog({
  title,
  onClose,
  children,
  initialFocusRef,
  size = 'medium',
  role = 'dialog',
  descriptionId,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(panelRef, { onEscape: onClose, initialFocusRef });

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        // Close only when the press starts on the backdrop itself, not inside the panel.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className={`${styles.panel} ${size === 'small' ? styles.small : ''}`}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
