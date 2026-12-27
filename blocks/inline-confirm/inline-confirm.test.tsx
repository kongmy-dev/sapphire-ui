import { expect, it, mock } from 'bun:test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InlineConfirm } from './inline-confirm.js';

it('arms inline, cancels on Escape with focus return, and confirms destructive action', async () => {
  const onConfirm = mock(() => undefined);
  const user = userEvent.setup();
  render(
    <InlineConfirm
      triggerLabel="Revoke"
      prompt="Stop active tokens?"
      destructive
      onConfirm={onConfirm}
    />,
  );

  await user.click(screen.getByRole('button', { name: 'Revoke' }));
  expect(screen.getByText('Stop active tokens?')).toBeDefined();
  await user.keyboard('{Escape}');
  expect(screen.queryByText('Stop active tokens?')).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Revoke' }),
  );

  await user.click(screen.getByRole('button', { name: 'Revoke' }));
  await user.click(screen.getByRole('button', { name: 'Revoke' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Stop active tokens?')).toBeNull();
});

it('cancels via button, supports non-destructive custom confirm label, and ignores Escape while busy', async () => {
  const onConfirm = mock(() => undefined);
  const user = userEvent.setup();
  const { rerender } = render(
    <InlineConfirm
      triggerLabel="Rotate"
      confirmLabel="Confirm rotate"
      cancelLabel="Keep"
      onConfirm={onConfirm}
    />,
  );

  await user.click(screen.getByRole('button', { name: 'Rotate' }));
  await user.click(screen.getByRole('button', { name: 'Keep' }));
  expect(screen.queryByRole('button', { name: 'Confirm rotate' })).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Rotate' }));
  rerender(
    <InlineConfirm
      triggerLabel="Rotate"
      confirmLabel="Confirm rotate"
      cancelLabel="Keep"
      busy
      onConfirm={onConfirm}
    />,
  );
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Confirm rotate' })).toBeDefined();
});
