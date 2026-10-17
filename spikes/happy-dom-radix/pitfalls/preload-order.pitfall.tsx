import { expect, test } from 'bun:test';
import { render, screen } from '@testing-library/react';

test('screen queries work after a single combined preload', () => {
  render(<button type="button">Hi</button>);

  expect(screen.getByRole('button', { name: 'Hi' })).toBeDefined();
});
