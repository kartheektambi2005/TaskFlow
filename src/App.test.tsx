// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeAll(() => {
  // jsdom does not implement matchMedia or scrollIntoView.
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
});

function column(name: string) {
  return screen.getByRole('region', { name });
}

describe('TaskFlow app', () => {
  it('renders the three default columns', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'TaskFlow' })).toBeInTheDocument();
    for (const name of ['To Do', 'In Progress', 'Done']) expect(column(name)).toBeInTheDocument();
  });

  it('adds a card through the modal and saves it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(within(column('Done')).getByRole('button', { name: /Add card/ }));
    await user.type(screen.getByLabelText(/Title/), 'Ship v1');
    await user.click(screen.getByRole('button', { name: 'Add card' }));

    expect(within(column('Done')).getByRole('heading', { name: 'Ship v1' })).toBeInTheDocument();
    expect(localStorage.getItem('taskflow:board')).toContain('Ship v1');
  });

  it('deletes a card after confirming, then undoes it from the toast', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Delete card Set up the board' }));
    await user.click(screen.getByRole('button', { name: 'Delete card' }));

    expect(screen.queryByRole('heading', { name: 'Set up the board' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Deleted card "Set up the board"');

    await user.click(screen.getByRole('button', { name: /Undo/ }));
    expect(screen.getByRole('heading', { name: 'Set up the board' })).toBeInTheDocument();
  });

  it('moves a card with the keyboard menu and keeps focus on it', async () => {
    const user = userEvent.setup();
    render(<App />);
    const moveButton = screen.getByRole('button', { name: 'Move card Set up the board' });
    moveButton.focus();
    await user.keyboard('{ArrowDown}');
    await user.click(screen.getByRole('menuitem', { name: 'Move to To Do' }));

    expect(
      within(column('To Do')).getByRole('heading', { name: 'Set up the board' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Move card Set up the board' })).toHaveFocus(),
    );
  });

  it('filters cards by search text after a short debounce', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole('searchbox', { name: 'Search cards' }), 'drag');

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Welcome to TaskFlow' }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { name: 'Drag me to another column' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByRole('heading', { name: 'Welcome to TaskFlow' })).toBeInTheDocument();
  });

  it('toggles and remembers the theme', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('taskflow:theme')).toBe('"dark"');
  });
});
