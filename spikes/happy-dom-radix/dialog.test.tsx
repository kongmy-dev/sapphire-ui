import { describe, expect, mock, test } from 'bun:test';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog } from 'radix-ui';

function DialogFixture({
  onOpenChange,
}: {
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <>
      <main>
        <p>Page content</p>
        <button type="button">Outside action</button>
      </main>
      <Dialog.Root onOpenChange={onOpenChange}>
        <Dialog.Trigger>Open dialog</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay data-testid="overlay" />
          <Dialog.Content>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>Update your public details.</Dialog.Description>
            <input aria-label="Display name" />
            <button type="button">Save</button>
            <Dialog.Close>Close</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function openTrigger() {
  return screen.getByRole('button', { name: 'Open dialog' });
}

describe('Radix Dialog under bun test + happy-dom', () => {
  test('1. trigger click opens a portalled dialog named by its title and description', async () => {
    const user = userEvent.setup();
    const { container } = render(<DialogFixture />);
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(openTrigger());

    const dialog = await screen.findByRole('dialog', {
      name: 'Edit profile',
      description: 'Update your public details.',
    });
    expect(dialog.parentElement).toBe(document.body);
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
  });

  test('2. focus moves into the dialog on open', async () => {
    const user = userEvent.setup();
    render(<DialogFixture />);
    const trigger = openTrigger();
    trigger.focus();

    await user.click(trigger);

    const dialog = await screen.findByRole('dialog');
    await waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true),
    );
    expect(document.activeElement).toBe(
      within(dialog).getByRole('textbox', { name: 'Display name' }),
    );
  });

  test('3. Tab wraps last to first and Shift+Tab wraps first to last', async () => {
    const user = userEvent.setup();
    render(<DialogFixture />);
    await user.click(openTrigger());
    const dialog = await screen.findByRole('dialog');
    const first = within(dialog).getByRole('textbox', { name: 'Display name' });
    const last = within(dialog).getByRole('button', { name: 'Close' });
    await waitFor(() => expect(document.activeElement).toBe(first));

    act(() => last.focus());
    expect(document.activeElement).toBe(last);
    await user.tab();
    expect(document.activeElement).toBe(first);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  test('4. Escape closes the dialog and focus returns to the trigger', async () => {
    const user = userEvent.setup();
    render(<DialogFixture />);
    const trigger = openTrigger();
    await user.click(trigger);
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  test('5. a pointer press outside the content closes a modal dialog', async () => {
    const user = userEvent.setup();
    const onOpenChange = mock();
    render(<DialogFixture onOpenChange={onOpenChange} />);
    await user.click(openTrigger());
    const dialog = await screen.findByRole('dialog');
    const overlay = screen.getByTestId('overlay');
    onOpenChange.mockClear();

    await user.pointer({
      keys: '[MouseLeft]',
      target: within(dialog).getByRole('button', { name: 'Save' }),
    });
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(onOpenChange).not.toHaveBeenCalled();

    await user.pointer([
      { keys: '[MouseLeft>]', target: overlay },
      { keys: '[/MouseLeft]' },
    ]);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('6. while open, outside content is aria-hidden and the body is scroll-locked', async () => {
    const user = userEvent.setup();
    const { container } = render(<DialogFixture />);
    expect(container.getAttribute('aria-hidden')).toBeNull();
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
    expect(getComputedStyle(document.body).overflow).not.toBe('hidden');

    await user.click(openTrigger());
    await screen.findByRole('dialog');

    expect(container.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('main')).toBeNull();
    expect(screen.getByRole('main', { hidden: true })).toBeDefined();
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(true);
    expect(getComputedStyle(document.body).overflow).toBe('hidden');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(container.getAttribute('aria-hidden')).toBeNull();
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
    expect(getComputedStyle(document.body).overflow).not.toBe('hidden');
  });
});
