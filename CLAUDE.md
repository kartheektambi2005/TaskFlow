# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

TaskFlow is a Kanban board: React 19 + TypeScript (strict) + Vite, with no runtime dependencies besides React. Drag and drop uses the native HTML5 API only. Do not add drag-and-drop or UI libraries.

## Commands

Run everything from the `taskflow/` directory (the repo root for this app).

```bash
npm run dev            # dev server, http://localhost:5173
npm run build          # tsc -b && vite build (type-check is part of the build)
npm run lint           # eslint .
npm run format         # prettier --write .
npm test               # vitest run (all tests once)
npx vitest run src/utils/board.test.ts          # one test file
npx vitest run -t "<test name>"                 # tests matching a name
```

Prettier: single quotes, semicolons, trailing commas, 100 columns.

## Architecture

**State** (`src/state/`) is a single `useReducer` exposed through `BoardContext` / `useBoard()`.

- The board is normalized: `Column.cardIds` owns card order, `Board.cards` is an id → card map. A move only rewrites id arrays.
- Two reducer layers in `boardReducer.ts`: `reduceBoard` (pure board changes, returns the same object when nothing changes) and `appReducer` (wraps it with undo snapshots and toast notices).
- **Undo:** delete, move and import store `{previous, label}`. Any other board change clears the snapshot, so undo can never discard newer edits. `describeUndoable` decides which actions are undoable; add new undoable actions there.
- **Ids and timestamps are created only in `actions.ts` (action creators)**, never in reducers, so reducers stay deterministic. Add new actions to the `Action` union in `types.ts`; `reduceBoard` has an exhaustive `never` check.
- `BoardProvider` loads `localStorage` once before first render and saves on every board change.
- UI state (search and filters, open modal, drag state) stays in components and hooks, not in the reducer. Filters only affect rendering, never the stored order.

**Moving cards** goes through one function, `moveCard(board, cardId, toColumnId, index)` in `utils/board.ts`. `index` means "insert before the card currently shown at that position". Drag and drop (`hooks/useDragAndDrop.ts`, using `getDropIndex` in `utils/`), the keyboard Move menu and undo all share it. When filters hide cards, `visibleIndexToColumnIndex` converts the on-screen position back to the real index. Keep that conversion whenever a move can happen under a filter.

**Persistence and untrusted data.** Saved and imported data is wrapped as `{ app, version, savedAt, board }`. `utils/validate.ts` (`validateBoard`) rebuilds the board from known fields only (type checks, length caps, de-duplication, rejects ids such as `__proto__`, 1 MB import limit). It runs on load, on import, and again inside the reducer's `IMPORT_BOARD`. `persistence.ts` and `utils/storage.ts` never throw. Corrupted data is backed up and a fresh board starts. Route any new stored or imported data through the same validation.

## Conventions

- ESLint enforces `consistent-type-imports` and bans `any`. It also bans `dangerouslySetInnerHTML`: user text must only be rendered through React.
- Styling is CSS Modules per component plus design tokens (including light and dark themes and `--column-width`) in `src/styles/global.css`. Use the tokens, not hard-coded colors.
- Accessibility is a requirement, not an extra. Dialogs use `useFocusTrap` (focus trap, Esc, focus restore, `inert` background). Every drag action needs a keyboard equivalent (the Move menu). Confirm dialogs start focus on Cancel. Respect `prefers-reduced-motion`.

## Testing

Vitest with tests next to the code (`*.test.ts` / `*.test.tsx`). The default environment is **node**. Component tests must start with `// @vitest-environment jsdom`. Setup is in `src/test/setup.ts`. Use Testing Library queries by role and accessible name.

## Deployment

`vite.config.ts` sets `base` to `/taskflow/` only when `GITHUB_PAGES` is set (GitHub Pages serves from a subpath). Vercel and local dev use `/`. `.github/workflows/deploy.yml` runs lint, tests and the build on pushes to `main`.
