# TaskFlow

An accessible Kanban task board built with **React, TypeScript and Vite**. Drag and drop uses
the **native HTML5 Drag and Drop API** (no drag-and-drop or UI libraries), and every drag action
also has a keyboard alternative. Your board is saved in the browser, with undo,
search/filtering, dark mode, and JSON import/export.

**Live demo:** [Vercel](https://your-project.vercel.app) ·
[GitHub Pages](https://your-username.github.io/taskflow/)
<!-- Replace both links after your first deployment. -->

![TaskFlow board in light theme](docs/screenshots/board-light.png)
![TaskFlow board in dark theme](docs/screenshots/board-dark.png)
![TaskFlow on a 320px wide phone screen](docs/screenshots/mobile.png)

<!-- Screenshot placeholders: add PNGs to docs/screenshots/ with these names. -->

## Features

- **Columns:** starts with To Do, In Progress and Done. Add, rename and delete columns.
- **Cards:** title, description, priority (low/medium/high), due date and labels. Add and edit
  them in a modal form; deleting asks for confirmation first.
- **Drag and drop:** move cards between columns and reorder them within a column. The target
  column is highlighted and a line shows exactly where the card will land.
- **Keyboard moves:** each card has a **Move** menu (Move up / Move down / Move to …), so drag
  and drop is never the only way to move a card.
- **Search and filters:** debounced text search across title, description and labels, plus
  filters by priority and by label.
- **Stats:** card count per column and for the whole board, overdue cards (cards in a column
  named "Done" never count as overdue), and the number of high-priority cards.
- **Undo:** a toast with an **Undo** button after a delete, move or import; Ctrl/Cmd+Z also
  works while the toast is showing.
- **Saved in your browser:** everything persists in `localStorage` using a versioned format.
  If saved data is corrupted, the app starts a fresh board, keeps a backup of the old data, and
  tells you.
- **Import/export:** download the board as a JSON file, or import one. Imports are validated
  and confirmed before they replace your board, and you can undo them.
- **Themes:** light and dark themes, remembered across reloads (defaults to your system setting).
- **Responsive:** works from 320px to 1440px; on small screens the columns scroll horizontally
  and snap into place.

## Tech stack

| Area    | Choice                                            |
| ------- | ------------------------------------------------- |
| UI      | React 19, TypeScript (strict, no `any`)           |
| Build   | Vite 7                                            |
| Styling | CSS Modules + CSS custom properties for theming   |
| State   | `useReducer` + Context, typed actions             |
| Testing | Vitest, Testing Library, jsdom                    |
| Quality | ESLint (typescript-eslint, react-hooks), Prettier |
| Hosting | Vercel and GitHub Pages (GitHub Actions)          |

There are no runtime dependencies besides React and React DOM.

## Run it locally

Requires Node.js 20.19 or newer (`.nvmrc` pins 22).

```bash
git clone https://github.com/your-username/taskflow.git
cd taskflow
npm install
npm run dev        # http://localhost:5173
```

| Script               | What it does                          |
| -------------------- | ------------------------------------- |
| `npm run dev`        | Start the dev server with hot reload  |
| `npm run build`      | Type-check and build to `dist/`       |
| `npm run preview`    | Serve the production build locally    |
| `npm test`           | Run all unit and component tests once |
| `npm run test:watch` | Run tests in watch mode               |
| `npm run lint`       | Lint with ESLint                      |
| `npm run format`     | Format everything with Prettier       |

## Deployment

The same code deploys to both hosts. The only difference is the base path, set in
`vite.config.ts`:

```ts
base: process.env.GITHUB_PAGES ? '/taskflow/' : '/',
```

**Vercel.** Import the repository in Vercel. It detects Vite automatically (build:
`npm run build`, output: `dist`). No `vercel.json` is needed: the app is a single page with no
client-side routes, so no rewrites are required.

**GitHub Pages.** `.github/workflows/deploy.yml` runs on every push to `main`: `npm ci` → lint →
tests → `npm run build` with `GITHUB_PAGES=true` → `actions/upload-pages-artifact` →
`actions/deploy-pages`. The workflow has only the permissions it needs (`contents: read`,
`pages: write`, `id-token: write`). One-time setup: in the repository go to **Settings → Pages →
Source** and choose **GitHub Actions**. The repository must be named `taskflow` (otherwise
change the base path).

No secrets, API keys or environment files are needed.

## Project structure

```
src/
├─ App.tsx                 # Layout, filter state, toast, Ctrl+Z
├─ types.ts                # Card, Column, Board, AppState and the Action union
├─ state/
│  ├─ boardReducer.ts      # reduceBoard (pure board changes) + appReducer (undo, notices)
│  ├─ actions.ts           # Action creators: the only place ids/timestamps are made
│  ├─ BoardContext.ts      # Context + useBoard() hook
│  ├─ BoardProvider.tsx    # useReducer, load once, save on every change
│  └─ persistence.ts       # localStorage load/save with corruption backup
├─ hooks/
│  ├─ useDragAndDrop.ts    # Native HTML5 DnD: drag state, drop index, handlers
│  ├─ useLocalStorage.ts   # Validated, persisted useState (+ cross-tab sync)
│  ├─ useDebounce.ts
│  ├─ useFocusTrap.ts      # Dialog focus trap, Esc, focus restore, inert background
│  └─ useTheme.ts
├─ utils/                  # Pure, unit-tested helpers
│  ├─ board.ts             # moveCard, reorder, visible → real index mapping
│  ├─ filter.ts            # Search/filter matching and board stats
│  ├─ validate.ts          # Versioned schema + strict validation of untrusted data
│  ├─ card.ts, text.ts, date.ts, dnd.ts, storage.ts, file.ts, focus.ts, id.ts
├─ components/
│  ├─ Board/  Column/  Card/  CardModal/  Toolbar/  Toast/
│  ├─ Dialog/              # Dialog + ConfirmDialog
│  ├─ MoveMenu/            # Keyboard "Move to…" menu
│  └─ Icon/
├─ styles/global.css       # Design tokens (light/dark), base styles, focus styles
└─ test/setup.ts
```

Tests sit next to the code they test (`*.test.ts` / `*.test.tsx`).

## What I learned / technical decisions

### Drag and drop with the native API

- **The basics of HTML5 DnD.** Cards are `draggable` and put their id into `dataTransfer` under a
  custom MIME type (`application/x-taskflow-card`). Columns are drop zones; `dragover` has to
  call `preventDefault()`, or the browser won't allow the drop. Checking the custom type means
  files or text dragged in from outside are ignored.
- **Working out the drop position.** On every `dragover` the hook measures the vertical midpoint
  of each rendered card and inserts before the first card whose midpoint is below the pointer.
  That calculation is a pure function (`getDropIndex`), so it has unit tests.
- **Avoiding flicker.** The drop indicator is drawn with `::before`/`::after` pseudo-elements, so
  it never shifts the layout. A shifting layout would move the midpoints and make the indicator
  jump around. `dragleave` events that only come from moving between child elements are ignored.
- **One move function for everything.** `moveCard(board, cardId, toColumnId, index)` treats
  `index` as "insert before the card that is _currently shown_ at this position". That's exactly
  what the drop line shows, so drag and drop, the keyboard menu and undo all use the same tested
  function. When filters hide some cards, `visibleIndexToColumnIndex` translates the on-screen
  position back to the real order.
- **Known limitation.** Mobile browsers have little or no support for HTML5 drag and drop on
  touch screens. The Move menu covers that case, and it's also the accessible path.

### State design

- **Normalized data.** `columns[]` holds the order (`cardIds`) and `cards` is a map from id to
  card. Moving a card only changes two id arrays and never copies card data.
- **A pure reducer with typed actions.** `Action` is a discriminated union, and TypeScript checks
  that every action type is handled. Ids and timestamps are created in the action creators, so
  the reducer itself is deterministic and easy to test.
- **Undo as snapshots.** Deletes, moves and imports save the previous board. Any other edit
  clears that snapshot, so undo can never throw away newer work. Because the state is immutable,
  a snapshot is just a reference and costs almost nothing.
- **UI state stays local.** Search and filter values, the open modal and the drag state live in
  components or hooks, not in the global reducer. Filters only decide what gets rendered; they
  never change the saved order.

### Persistence and security

- Every `localStorage` access and `JSON.parse` goes through helpers that never throw (private
  mode, full storage and corrupted data are all handled).
- Saved and exported data is wrapped in `{ app, version, savedAt, board }`, so a future version
  can migrate older data.
- Imported or stored data is **untrusted**. `validateBoard` rebuilds the board from known fields
  only: it checks types, trims text and caps lengths, removes duplicates, rejects ids such as
  `__proto__`, and limits imports to 1 MB. The reducer validates imported boards a second time
  as an extra safeguard.
- User text is only ever rendered by React, which escapes it. ESLint has a rule that bans
  `dangerouslySetInnerHTML`.

### Accessibility

- Dialogs use a custom `useFocusTrap` hook: focus moves into the dialog, Tab wraps inside it,
  Esc closes it, focus returns to the element that opened it, and the page behind it is `inert`.
- Confirm dialogs use `role="alertdialog"`, and focus starts on **Cancel**, so pressing Enter can
  never delete anything by accident.
- The Move menu follows the WAI-ARIA menu button pattern (arrow keys, Home/End, Esc).
- The toast lives in an `aria-live` region that is always present, and it doesn't auto-hide
  while you hover over it or focus it.
- Every control has a label. Focus styles are clearly visible, there's a skip link, and
  `prefers-reduced-motion` is respected. After a card is moved or deleted, focus moves somewhere
  sensible instead of getting lost.
- Color tokens were checked against WCAG AA contrast in both themes.

### Testing

79 tests: pure helpers and the reducer run in Node; components run in jsdom with Testing
Library, which finds elements by role and accessible name, the same way assistive technology
does. That covers the focus trap, form validation, the keyboard menu, persistence and recovery,
and full user flows (add, delete + undo, keyboard move, search, theme).
