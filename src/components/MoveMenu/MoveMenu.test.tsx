// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MoveMenu } from './MoveMenu';

function setup() {
  const toDone = vi.fn();
  const up = vi.fn();
  render(
    <MoveMenu
      cardTitle="Write tests"
      items={[
        { key: 'up', label: 'Move up', onSelect: up },
        { key: 'done', label: 'Move to Done', onSelect: toDone },
      ]}
    />,
  );
  return { user: userEvent.setup(), toDone, up };
}

describe('MoveMenu (keyboard alternative to drag and drop)', () => {
  it('opens with ArrowDown and focuses the first item', async () => {
    const { user } = setup();
    const button = screen.getByRole('button', { name: 'Move card Write tests' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    button.focus();
    await user.keyboard('{ArrowDown}');

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'Move up' })).toHaveFocus();
  });

  it('navigates with arrow keys and selects with Enter', async () => {
    const { user, toDone } = setup();
    screen.getByRole('button', { name: 'Move card Write tests' }).focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Move to Done' })).toHaveFocus();

    await user.keyboard('{ArrowDown}'); // wraps around
    expect(screen.getByRole('menuitem', { name: 'Move up' })).toHaveFocus();

    await user.keyboard('{End}{Enter}');
    expect(toDone).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes on Escape and returns focus to the button', async () => {
    const { user, up, toDone } = setup();
    const button = screen.getByRole('button', { name: 'Move card Write tests' });
    await user.click(button);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(up).not.toHaveBeenCalled();
    expect(toDone).not.toHaveBeenCalled();
  });
});
