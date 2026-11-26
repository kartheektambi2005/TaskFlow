import { useId, useRef, useState, type FormEvent } from 'react';
import { PRIORITIES, type CardInput, type Priority } from '../../types';
import { parseLabels, sanitizeCardInput } from '../../utils/card';
import { LIMITS } from '../../utils/text';
import { Dialog } from '../Dialog/Dialog';
import styles from './CardModal.module.css';

interface CardModalProps {
  mode: 'create' | 'edit';
  initial?: CardInput;
  columnTitle: string;
  onSave: (input: CardInput) => void;
  onClose: () => void;
}

const EMPTY: CardInput = {
  title: '',
  description: '',
  priority: 'medium',
  dueDate: null,
  labels: [],
};

const PRIORITY_TEXT: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' };

export function CardModal({ mode, initial = EMPTY, columnTitle, onSave, onClose }: CardModalProps) {
  const id = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [priority, setPriority] = useState<Priority>(initial.priority);
  const [dueDate, setDueDate] = useState(initial.dueDate ?? '');
  const [labelsText, setLabelsText] = useState(initial.labels.join(', '));
  const [titleError, setTitleError] = useState<string | null>(null);

  const previewLabels = parseLabels(labelsText);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const clean = sanitizeCardInput({
      title,
      description,
      priority,
      dueDate: dueDate || null,
      labels: previewLabels,
    });
    if (!clean) {
      setTitleError('Please enter a title.');
      titleRef.current?.focus();
      return;
    }
    onSave(clean);
  }

  return (
    <Dialog
      title={mode === 'create' ? `New card in ${columnTitle}` : 'Edit card'}
      onClose={onClose}
      initialFocusRef={titleRef}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor={`${id}-title`}>
            Title <span aria-hidden="true">*</span>
          </label>
          <input
            ref={titleRef}
            id={`${id}-title`}
            className="input"
            value={title}
            maxLength={LIMITS.cardTitle}
            required
            aria-invalid={titleError ? true : undefined}
            aria-describedby={titleError ? `${id}-title-error` : undefined}
            onChange={(event) => {
              setTitle(event.target.value);
              if (titleError) setTitleError(null);
            }}
          />
          {titleError && (
            <p id={`${id}-title-error`} className={styles.error} role="alert">
              {titleError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-description`}>Description</label>
          <textarea
            id={`${id}-description`}
            className={`input ${styles.textarea}`}
            value={description}
            maxLength={LIMITS.description}
            rows={4}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor={`${id}-priority`}>Priority</label>
            <select
              id={`${id}-priority`}
              className="input"
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_TEXT[p]}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor={`${id}-due`}>Due date</label>
            <input
              id={`${id}-due`}
              type="date"
              className="input"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-labels`}>Labels</label>
          <input
            id={`${id}-labels`}
            className="input"
            value={labelsText}
            placeholder="e.g. bug, frontend"
            aria-describedby={`${id}-labels-hint`}
            onChange={(event) => setLabelsText(event.target.value)}
          />
          <p id={`${id}-labels-hint`} className={styles.hint}>
            Separate labels with commas. Up to {LIMITS.maxLabels} labels.
          </p>
          {previewLabels.length > 0 && (
            <ul className={styles.chips} aria-label="Label preview">
              {previewLabels.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.actions}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {mode === 'create' ? 'Add card' : 'Save changes'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
