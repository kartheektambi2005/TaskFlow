// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CardModal } from './CardModal';

describe('CardModal', () => {
  it('focuses the title and shows an error for an empty title', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<CardModal mode="create" columnTitle="To Do" onSave={onSave} onClose={() => {}} />);

    const title = screen.getByLabelText(/Title/);
    expect(title).toHaveFocus();

    await user.type(title, '   ');
    await user.click(screen.getByRole('button', { name: 'Add card' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a title.');
    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(title).toHaveAccessibleDescription('Please enter a title.');
  });

  it('saves trimmed, cleaned values', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<CardModal mode="create" columnTitle="To Do" onSave={onSave} onClose={() => {}} />);

    await user.type(screen.getByLabelText(/Title/), '  Ship it  ');
    await user.type(screen.getByLabelText('Description'), 'Release notes');
    await user.selectOptions(screen.getByLabelText('Priority'), 'high');
    await user.type(screen.getByLabelText('Labels'), 'Release, ui, release');
    await user.click(screen.getByRole('button', { name: 'Add card' }));

    expect(onSave).toHaveBeenCalledWith({
      title: 'Ship it',
      description: 'Release notes',
      priority: 'high',
      dueDate: null,
      labels: ['release', 'ui'],
    });
  });

  it('pre-fills values when editing and closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <CardModal
        mode="edit"
        columnTitle="Done"
        initial={{
          title: 'Old',
          description: '',
          priority: 'low',
          dueDate: '2026-12-01',
          labels: ['a'],
        }}
        onSave={() => {}}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Title/)).toHaveValue('Old');
    expect(screen.getByLabelText('Due date')).toHaveValue('2026-12-01');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
