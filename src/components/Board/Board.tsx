import { useState, type FormEvent } from 'react';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import type { CardInput } from '../../types';
import { findColumnOfCard, getColumnCards } from '../../utils/board';
import { toLocalISODate } from '../../utils/date';
import { LIMITS } from '../../utils/text';
import { CardModal } from '../CardModal/CardModal';
import { Column } from '../Column/Column';
import { Icon } from '../Icon/Icon';
import styles from './Board.module.css';

/** Which card form is open: creating a card in a column, or editing an existing card. */
type Editor = { mode: 'create'; columnId: string } | { mode: 'edit'; cardId: string } | null;

export function Board() {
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

  return (
    <div className={styles.board}>
      {board.columns.map((column) => (
        <Column
          key={column.id}
          column={column}
          cards={getColumnCards(board, column)}
          today={today}
          onAddCard={(columnId) => setEditor({ mode: 'create', columnId })}
          onEditCard={(cardId) => setEditor({ mode: 'edit', cardId })}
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
