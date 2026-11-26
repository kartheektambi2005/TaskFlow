import type { Board, Card, Column } from '../types';
import { cleanLabels, isPriority } from './card';
import { isValidISODate } from './date';
import { cleanMultiline, cleanText, LIMITS } from './text';

/** Bump this when the stored shape changes, and add a migration in `parseBoardEnvelope`. */
export const SCHEMA_VERSION = 1;
export const APP_ID = 'taskflow';
const MAX_CARDS = 2000;

/** The shape written to localStorage and to exported files. */
export interface BoardEnvelope {
  app: typeof APP_ID;
  version: number;
  savedAt: string;
  board: Board;
}

export type ValidationResult = { ok: true; board: Board } | { ok: false; error: string };

export function createEnvelope(board: Board, now: Date = new Date()): BoardEnvelope {
  return { app: APP_ID, version: SCHEMA_VERSION, savedAt: now.toISOString(), board };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
const RESERVED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Ids become object keys, so reject anything that could touch the prototype chain. */
function isSafeId(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value) && !RESERVED_KEYS.has(value);
}

class ValidationError extends Error {}

function fail(message: string): never {
  throw new ValidationError(message);
}

function validateCard(raw: unknown, id: string): Card {
  if (!isRecord(raw)) fail(`Card "${id}" is missing or is not an object.`);
  if (raw.id !== undefined && raw.id !== id) fail(`Card "${id}" has a mismatched id.`);

  const title = typeof raw.title === 'string' ? cleanText(raw.title, LIMITS.cardTitle) : '';
  if (!title) fail(`Card "${id}" needs a non-empty title.`);

  const description =
    raw.description === undefined
      ? ''
      : typeof raw.description === 'string'
        ? cleanMultiline(raw.description, LIMITS.description)
        : fail(`Card "${id}" has an invalid description.`);

  if (!isPriority(raw.priority)) fail(`Card "${id}" has an invalid priority.`);

  const dueDate =
    raw.dueDate === null || raw.dueDate === undefined
      ? null
      : typeof raw.dueDate === 'string' && isValidISODate(raw.dueDate)
        ? raw.dueDate
        : fail(`Card "${id}" has an invalid due date.`);

  const labels =
    raw.labels === undefined
      ? []
      : Array.isArray(raw.labels) && raw.labels.every((label) => typeof label === 'string')
        ? cleanLabels(raw.labels as string[])
        : fail(`Card "${id}" has invalid labels.`);

  const createdAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : 0;

  return { id, title, description, priority: raw.priority, dueDate, labels, createdAt };
}

function validateBoardOrThrow(input: unknown): Board {
  if (!isRecord(input)) fail('The board must be an object.');
  const { columns, cards } = input;
  if (!Array.isArray(columns)) fail('"columns" must be a list.');
  if (columns.length > LIMITS.maxColumns)
    fail(`A board can have at most ${LIMITS.maxColumns} columns.`);
  if (!isRecord(cards)) fail('"cards" must be an object.');

  const columnIds = new Set<string>();
  const placedCardIds = new Set<string>();
  const cleanColumns: Column[] = [];
  const cleanCards: Record<string, Card> = {};

  columns.forEach((rawColumn: unknown, index) => {
    const position = index + 1;
    if (!isRecord(rawColumn)) fail(`Column ${position} is not an object.`);
    if (!isSafeId(rawColumn.id) || columnIds.has(rawColumn.id)) {
      fail(`Column ${position} has a missing, invalid or duplicate id.`);
    }
    const title =
      typeof rawColumn.title === 'string' ? cleanText(rawColumn.title, LIMITS.columnTitle) : '';
    if (!title) fail(`Column ${position} needs a non-empty title.`);
    if (!Array.isArray(rawColumn.cardIds)) fail(`Column "${title}" has no card list.`);

    const cardIds: string[] = [];
    for (const cardId of rawColumn.cardIds as unknown[]) {
      if (!isSafeId(cardId)) fail(`Column "${title}" contains an invalid card id.`);
      if (placedCardIds.has(cardId)) fail(`Card "${cardId}" appears more than once.`);
      if (!Object.hasOwn(cards, cardId)) fail(`Card "${cardId}" is listed but missing.`);
      cleanCards[cardId] = validateCard(cards[cardId], cardId);
      placedCardIds.add(cardId);
      cardIds.push(cardId);
    }
    if (placedCardIds.size > MAX_CARDS) fail(`A board can have at most ${MAX_CARDS} cards.`);

    columnIds.add(rawColumn.id);
    cleanColumns.push({ id: rawColumn.id, title, cardIds });
  });

  // Cards that no column references are dropped: they could never be shown.
  return { columns: cleanColumns, cards: cleanCards };
}

/**
 * Validates untrusted data (localStorage or an imported file) and returns a clean copy built
 * only from known fields. Never trusts the input's shape; never throws.
 */
export function validateBoard(input: unknown): ValidationResult {
  try {
    return { ok: true, board: validateBoardOrThrow(input) };
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, error: error.message };
    return { ok: false, error: 'The board data could not be read.' };
  }
}

/** Checks the versioned wrapper, migrates older versions, then validates the board. */
export function parseBoardEnvelope(input: unknown): ValidationResult {
  if (!isRecord(input) || input.app !== APP_ID) {
    return { ok: false, error: 'This is not a TaskFlow board file.' };
  }
  if (typeof input.version !== 'number' || !Number.isInteger(input.version)) {
    return { ok: false, error: 'The board file has no valid version number.' };
  }
  if (input.version > SCHEMA_VERSION) {
    return { ok: false, error: 'This board was made with a newer version of TaskFlow.' };
  }
  // Version 1 is the first schema, so there is nothing to migrate yet. A future version 2
  // would transform `input.board` here before validating it.
  return validateBoard(input.board);
}
