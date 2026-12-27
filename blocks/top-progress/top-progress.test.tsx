import { expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { TopProgress } from './top-progress.js';

it('announces progressbar when active and hides from assistive tech when idle', () => {
  const { rerender } = render(<TopProgress active label="Saving settings" />);

  const bar = screen.getByRole('progressbar', { name: 'Saving settings' });
  expect(bar.getAttribute('aria-busy')).toBe('true');
  expect(bar.hasAttribute('data-active')).toBe(true);

  rerender(<TopProgress active={false} />);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(bar.hasAttribute('data-active')).toBe(false);
  expect(bar.getAttribute('aria-hidden')).toBe('true');
});
