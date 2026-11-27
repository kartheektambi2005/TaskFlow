# TaskFlow

A simple Kanban task board built with **React, TypeScript and Vite**.
Drag and drop uses the native HTML5 API (no UI or drag-and-drop libraries), and every move
also works with the keyboard.

## Features

- **Columns:** To Do, In Progress and Done by default. Add, rename and delete columns.
- **Cards:** title, description, priority, due date and labels.
- **Drag and drop:** move cards between columns or reorder them. A **Move** menu does the same
  from the keyboard.
- **Search and filters:** search text, filter by priority and label.
- **Stats:** cards per column, overdue cards and high-priority cards.
- **Undo:** after a delete, move or import (button or Ctrl/Cmd+Z).
- **Saved in your browser** (`localStorage`), with JSON import and export.
- **Light and dark theme**, and works on screens from 320px wide.

## Tech stack

React 19 · TypeScript · Vite · CSS Modules · Vitest + Testing Library · ESLint + Prettier

## Getting started

Requires Node.js 20.19 or newer.

```bash
cd taskflow
npm install
npm run dev        # http://localhost:5173
```

| Command           | What it does                  |
| ----------------- | ----------------------------- |
| `npm run dev`     | Start the dev server          |
| `npm run build`   | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build  |
| `npm test`        | Run the tests                 |
| `npm run lint`    | Check code with ESLint        |
| `npm run format`  | Format code with Prettier     |

## Project structure

```
src/
├─ components/   # Board, Column, Card, CardModal, Toolbar, Toast, Dialog, MoveMenu
├─ state/        # Reducer, actions, context and localStorage persistence
├─ hooks/        # Drag and drop, focus trap, theme, debounce
├─ utils/        # Pure helpers: moving cards, filtering, validation
└─ styles/       # Global styles and light/dark theme colors
```

Tests sit next to the code they test.

## Notes

- **Undo** keeps a snapshot of the previous board, so it never overwrites newer work.
- **Imported and saved data is validated** before it is used, and corrupted data is backed up.
- **Accessibility:** focus-trapped dialogs, labelled controls, visible focus, a skip link and
  reduced-motion support.
- **Touch screens:** mobile browsers barely support HTML5 drag and drop, so use the **Move** menu.
