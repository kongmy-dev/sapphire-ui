import { expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { StatusDot } from './status-dot.js';

it('renders tone, label, and optional pulse state', () => {
  const { rerender } = render(
    <StatusDot tone="active" pulse>
      Live
    </StatusDot>,
  );
  const dot = screen.getByText('Live').closest('[data-slot="status-dot"]');
  expect(dot?.getAttribute('data-tone')).toBe('active');
  expect(dot?.hasAttribute('data-pulse')).toBe(true);
  expect(dot?.querySelector('.sp-status-dot-indicator')).not.toBeNull();

  rerender(<StatusDot tone={null}>Paused</StatusDot>);
  const paused = screen.getByText('Paused').closest('[data-slot="status-dot"]');
  expect(paused?.getAttribute('data-tone')).toBeNull();
  expect(paused?.hasAttribute('data-pulse')).toBe(false);
});
