import { useRef, useState, type ChangeEvent } from 'react';
import type { Board } from '../../types';
import { useBoard } from '../../state/BoardContext';
import { actions } from '../../state/actions';
import { toLocalISODate } from '../../utils/date';
import { downloadJson, readJsonFile } from '../../utils/file';
import { safeJsonParse } from '../../utils/storage';
import { createEnvelope, parseBoardEnvelope } from '../../utils/validate';
import { ConfirmDialog } from '../Dialog/ConfirmDialog';
import { Icon } from '../Icon/Icon';

/** Export the board as a JSON file, or import one (validated, confirmed, undoable). */
export function ImportExport() {
  const { state, dispatch } = useBoard();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Board | null>(null);

  function handleExport() {
    downloadJson(`taskflow-board-${toLocalISODate(new Date())}.json`, createEnvelope(state.board));
    dispatch(actions.notify('Board exported as a JSON file.', 'success'));
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow choosing the same file again later.
    if (!file) return;

    const read = await readJsonFile(file);
    if (!read.ok) {
      dispatch(actions.notify(read.error, 'error'));
      return;
    }
    const parsed = safeJsonParse(read.text);
    if (!parsed.ok) {
      dispatch(actions.notify('Import failed: the file is not valid JSON.', 'error'));
      return;
    }
    const result = parseBoardEnvelope(parsed.value);
    if (!result.ok) {
      dispatch(actions.notify(`Import failed: ${result.error}`, 'error'));
      return;
    }
    setPending(result.board);
  }

  const pendingCards = pending ? Object.keys(pending.cards).length : 0;

  return (
    <>
      <button
        type="button"
        className="icon-btn"
        onClick={handleExport}
        aria-label="Export board as JSON"
        title="Export board"
      >
        <Icon name="download" />
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => fileInputRef.current?.click()}
        aria-label="Import board from JSON"
        title="Import board"
      >
        <Icon name="upload" />
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFileChange}
      />

      {pending && (
        <ConfirmDialog
          title="Replace your board?"
          message={`The imported board has ${pending.columns.length} column(s) and ${pendingCards} card(s). It will replace your current board. You can undo this right after.`}
          confirmLabel="Replace board"
          tone="primary"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            dispatch(actions.importBoard(pending));
            setPending(null);
          }}
        />
      )}
    </>
  );
}
