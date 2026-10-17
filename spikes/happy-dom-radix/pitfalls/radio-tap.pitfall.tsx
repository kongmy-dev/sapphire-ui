import { expect, test } from 'bun:test';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RadioGroup } from 'radix-ui';

test('a tapped ArrowDown moves RadioGroup focus but leaves the radio unchecked', async () => {
  const user = userEvent.setup();
  render(
    <RadioGroup.Root defaultValue="a" aria-label="Plan">
      <RadioGroup.Item value="a" aria-label="Free" />
      <RadioGroup.Item value="b" aria-label="Pro" />
    </RadioGroup.Root>,
  );
  await user.tab();
  const pro = screen.getByRole('radio', { name: 'Pro' });

  await user.keyboard('{ArrowDown}');

  await waitFor(() => expect(document.activeElement).toBe(pro));
  expect(pro.getAttribute('aria-checked')).toBe('false');
});
