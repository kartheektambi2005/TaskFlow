/**
 * Given the vertical midpoints of the cards in a column (top to bottom) and the pointer's Y
 * position, returns where a dropped card should be inserted: before the first card whose
 * midpoint is below the pointer, or at the end.
 */
export function getDropIndex(midpoints: readonly number[], pointerY: number): number {
  const index = midpoints.findIndex((midpoint) => pointerY < midpoint);
  return index === -1 ? midpoints.length : index;
}
