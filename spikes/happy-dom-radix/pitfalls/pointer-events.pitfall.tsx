import { expect, test } from 'bun:test';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog } from 'radix-ui';

function Fixture() {
  return (
    <>
      <main>
        <button type="button">Outside action</button>
      </main>
      <Dialog.Root>
        <Dialog.Trigger>Open dialog</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>Body</Dialog.Description>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

test('user.click on page content behind an open modal is refused', async () => {
  const user = userEvent.setup();
  render(<Fixture />);
  await user.click(screen.getByRole('button', { name: 'Open dialog' }));
  await screen.findByRole('dialog');
  const outside = screen.getByRole('button', {
    name: 'Outside action',
    hidden: true,
  });
  console.log('body inline pointer-events:', document.body.style.pointerEvents);

  const message = await user.click(outside).then(
    () => 'click was accepted',
    (error: Error) => error.message,
  );

  console.log(message);
  expect(message).toContain('inherits `pointer-events: none`');
});
