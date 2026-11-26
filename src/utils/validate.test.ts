import { describe, expect, it } from 'vitest';
import { createEnvelope, parseBoardEnvelope, SCHEMA_VERSION, validateBoard } from './validate';
import { createDefaultBoard } from './defaultBoard';

const validCard = {
  id: 'c1',
  title: 'Card',
  description: 'Desc',
  priority: 'low',
  dueDate: '2026-03-01',
  labels: ['x'],
  createdAt: 1,
};

function boardWith(overrides: Record<string, unknown> = {}) {
  return {
    columns: [{ id: 'col1', title: 'Todo', cardIds: ['c1'] }],
    cards: { c1: validCard },
    ...overrides,
  };
}

describe('validateBoard', () => {
  it('accepts the default board', () => {
    const board = createDefaultBoard(0);
    expect(validateBoard(board)).toEqual({ ok: true, board });
  });

  it('accepts a valid board and drops unknown fields', () => {
    const result = validateBoard({ ...boardWith(), extra: 'ignored' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(Object.keys(result.board)).toEqual(['columns', 'cards']);
  });

  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'board'],
    ['missing columns', { cards: {} }],
    ['missing cards', { columns: [] }],
  ])('rejects %s', (_, input) => {
    expect(validateBoard(input).ok).toBe(false);
  });

  it('rejects a card id that is listed but missing', () => {
    const result = validateBoard(boardWith({ cards: {} }));
    expect(result).toEqual({ ok: false, error: 'Card "c1" is listed but missing.' });
  });

  it('rejects a card listed in two columns', () => {
    const result = validateBoard(
      boardWith({
        columns: [
          { id: 'a', title: 'A', cardIds: ['c1'] },
          { id: 'b', title: 'B', cardIds: ['c1'] },
        ],
      }),
    );
    expect(result.ok).toBe(false);
  });

  it('rejects invalid card fields', () => {
    for (const bad of [
      { priority: 'urgent' },
      { title: '   ' },
      { dueDate: '31/12/2026' },
      { labels: 'not-a-list' },
      { description: 42 },
    ]) {
      expect(validateBoard(boardWith({ cards: { c1: { ...validCard, ...bad } } })).ok).toBe(false);
    }
  });

  it('rejects ids that could pollute the prototype', () => {
    const json =
      '{"columns":[{"id":"a","title":"A","cardIds":["__proto__"]}],"cards":{"__proto__":{"title":"x","priority":"low"}}}';
    expect(validateBoard(JSON.parse(json)).ok).toBe(false);
    expect(
      validateBoard(boardWith({ columns: [{ id: 'constructor', title: 'A', cardIds: [] }] })).ok,
    ).toBe(false);
  });

  it('cleans text: trims and caps lengths', () => {
    const result = validateBoard(
      boardWith({ cards: { c1: { ...validCard, title: `  ${'y'.repeat(300)} ` } } }),
    );
    expect(result.ok && result.board.cards.c1?.title.length).toBe(120);
  });

  it('drops cards that no column references', () => {
    const result = validateBoard(
      boardWith({ cards: { c1: validCard, orphan: { ...validCard, id: 'orphan' } } }),
    );
    expect(result.ok && Object.keys(result.board.cards)).toEqual(['c1']);
  });
});

describe('parseBoardEnvelope', () => {
  it('round-trips an envelope', () => {
    const board = createDefaultBoard(0);
    const result = parseBoardEnvelope(JSON.parse(JSON.stringify(createEnvelope(board))));
    expect(result).toEqual({ ok: true, board });
  });

  it('rejects other files and newer versions', () => {
    expect(parseBoardEnvelope({ app: 'other', version: 1, board: {} }).ok).toBe(false);
    expect(parseBoardEnvelope({ app: 'taskflow', board: {} }).ok).toBe(false);
    expect(
      parseBoardEnvelope({
        app: 'taskflow',
        version: SCHEMA_VERSION + 1,
        board: createDefaultBoard(),
      }),
    ).toEqual({ ok: false, error: 'This board was made with a newer version of TaskFlow.' });
  });
});
