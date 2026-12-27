import { afterEach, expect, it, mock } from 'bun:test';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopyValue } from './copy-value.js';

const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

afterEach(() => {
  if (descriptor === undefined) Reflect.deleteProperty(navigator, 'clipboard');
  else Object.defineProperty(navigator, 'clipboard', descriptor);
});

it('copies the underlying value and reports copied state', async () => {
  const writeText = mock(async () => undefined);
  const onCopied = mock(() => undefined);
  const user = userEvent.setup({ writeToClipboard: false });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  render(
    <CopyValue
      label="Client ID"
      value="cli_98a2f"
      displayValue="cli_98a2…"
      onCopied={onCopied}
    />,
  );
  expect(screen.getByText('Client ID')).toBeDefined();
  expect(screen.getByText('cli_98a2…')).toBeDefined();

  await user.click(screen.getByRole('button', { name: 'Copy Client ID' }));
  await waitFor(() => expect(screen.getByText('Copied')).toBeDefined());
  expect(writeText).toHaveBeenCalledWith('cli_98a2f');
  expect(onCopied).toHaveBeenCalledWith('cli_98a2f');
});

it('falls back to raw value and generic accessible name when label is omitted', async () => {
  const writeText = mock(async () => undefined);
  const user = userEvent.setup({ writeToClipboard: false });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  render(<CopyValue value="tok_plain" />);

  expect(screen.getByText('tok_plain')).toBeDefined();
  await user.click(screen.getByRole('button', { name: 'Copy value' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Copied' })).toBeDefined(),
  );
  expect(writeText).toHaveBeenCalledWith('tok_plain');
});
