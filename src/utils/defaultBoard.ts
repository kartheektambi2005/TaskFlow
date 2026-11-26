import type { Board } from '../types';

/** The board a first-time visitor sees: three columns and a few example cards. */
export function createDefaultBoard(now: number = Date.now()): Board {
  return {
    columns: [
      { id: 'col_todo', title: 'To Do', cardIds: ['card_welcome', 'card_filter'] },
      { id: 'col_progress', title: 'In Progress', cardIds: ['card_drag'] },
      { id: 'col_done', title: 'Done', cardIds: ['card_done'] },
    ],
    cards: {
      card_welcome: {
        id: 'card_welcome',
        title: 'Welcome to TaskFlow',
        description: 'Open a card to edit it. Everything is saved in your browser.',
        priority: 'medium',
        dueDate: null,
        labels: ['getting-started'],
        createdAt: now,
      },
      card_filter: {
        id: 'card_filter',
        title: 'Try searching and filtering',
        description: 'Use the toolbar to search by text or filter by priority and label.',
        priority: 'low',
        dueDate: null,
        labels: ['getting-started', 'tips'],
        createdAt: now,
      },
      card_drag: {
        id: 'card_drag',
        title: 'Drag me to another column',
        description: 'Prefer the keyboard? Use the Move menu on the card instead.',
        priority: 'high',
        dueDate: null,
        labels: ['tips'],
        createdAt: now,
      },
      card_done: {
        id: 'card_done',
        title: 'Set up the board',
        description: '',
        priority: 'low',
        dueDate: null,
        labels: [],
        createdAt: now,
      },
    },
  };
}
