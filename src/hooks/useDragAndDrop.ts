import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { getDropIndex } from '../utils/dnd';

/** Custom MIME type so we only react to TaskFlow cards, not files or text dragged from elsewhere. */
const CARD_MIME = 'application/x-taskflow-card';

export interface DropTarget {
  columnId: string;
  /** Insertion index among the cards rendered in the column. */
  index: number;
}

export interface DragState {
  draggingId: string | null;
  dropTarget: DropTarget | null;
}

/** Works out the insertion index from the pointer position and the rendered cards' positions. */
function indexFromPointer(container: HTMLElement, pointerY: number): number {
  const cards = container.querySelectorAll<HTMLElement>('[data-card-id]');
  const midpoints = Array.from(cards, (card) => {
    const rect = card.getBoundingClientRect();
    return rect.top + rect.height / 2;
  });
  return getDropIndex(midpoints, pointerY);
}

function isCardDrag(event: DragEvent<HTMLElement>): boolean {
  // During dragover the data itself is hidden for security, but the list of types is readable.
  return Array.from(event.dataTransfer.types).includes(CARD_MIME);
}

/**
 * Native HTML5 Drag and Drop for cards and columns.
 *
 * - Cards get `draggable` and `dragstart`/`dragend` handlers (`getCardProps`).
 * - Columns are drop zones: `dragover` must call `preventDefault()` to allow a drop, and is
 *   also where we compute the drop indicator position (`getColumnProps`).
 * - `onDrop` receives the card id and the target column + display index.
 */
export function useDragAndDrop(onDrop: (cardId: string, target: DropTarget) => void) {
  const [state, setState] = useState<DragState>({ draggingId: null, dropTarget: null });

  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  });

  const reset = useCallback(() => setState({ draggingId: null, dropTarget: null }), []);

  const getCardProps = useCallback(
    (cardId: string) => ({
      draggable: true,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        // Ignore drags that start on something else (e.g. selected text inside a dialog).
        if (event.target !== event.currentTarget) return;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(CARD_MIME, cardId);
        event.dataTransfer.setData('text/plain', cardId); // Firefox needs some data to start a drag.
        // Update styles after this event: changing the dragged element synchronously during
        // dragstart can make some browsers cancel the drag. A functional update keeps any
        // drop target that a fast `dragover` may already have set.
        setTimeout(() => setState((prev) => ({ ...prev, draggingId: cardId })), 0);
      },
      onDragEnd: reset,
    }),
    [reset],
  );

  const getColumnProps = useCallback(
    (columnId: string) => ({
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (!isCardDrag(event)) return;
        event.preventDefault(); // Without this the browser does not allow dropping here.
        event.dataTransfer.dropEffect = 'move';
        const index = indexFromPointer(event.currentTarget, event.clientY);
        // dragover fires many times per second; only re-render when the target changes.
        setState((prev) =>
          prev.dropTarget?.columnId === columnId && prev.dropTarget.index === index
            ? prev
            : { ...prev, dropTarget: { columnId, index } },
        );
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        // dragleave also fires when moving between child elements; ignore those.
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setState((prev) =>
          prev.dropTarget?.columnId === columnId ? { ...prev, dropTarget: null } : prev,
        );
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (!isCardDrag(event)) return;
        event.preventDefault();
        const cardId = event.dataTransfer.getData(CARD_MIME);
        const index = indexFromPointer(event.currentTarget, event.clientY);
        reset();
        if (cardId) onDropRef.current(cardId, { columnId, index });
      },
    }),
    [reset],
  );

  return { dragState: state, getCardProps, getColumnProps };
}

export type CardDragProps = ReturnType<ReturnType<typeof useDragAndDrop>['getCardProps']>;
export type ColumnDropProps = ReturnType<ReturnType<typeof useDragAndDrop>['getColumnProps']>;
