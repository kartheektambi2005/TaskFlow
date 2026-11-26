/**
 * Moves keyboard focus to a control inside a card after React has re-rendered it.
 * Needed after a keyboard move: the card is re-mounted in its new column, so the
 * element that had focus no longer exists.
 */
export function focusCardControl(cardId: string, selector = '[data-move-button]'): void {
  // A macrotask runs after React has committed the update (and, unlike requestAnimationFrame,
  // still runs when the tab is in the background).
  setTimeout(() => {
    const card = document.querySelector(`[data-card-id="${CSS.escape(cardId)}"]`);
    const target = card?.querySelector<HTMLElement>(selector);
    if (!target) return;
    target.focus();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

/** Focuses the first element matching `selector` (inside `scope`) after React re-renders. */
export function focusLater(selector: string, scope: ParentNode = document): void {
  setTimeout(() => scope.querySelector<HTMLElement>(selector)?.focus(), 0);
}
