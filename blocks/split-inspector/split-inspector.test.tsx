import { expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import {
  SplitInspector,
  SplitInspectorList,
  SplitInspectorPane,
} from './split-inspector.js';

it('renders split list and detail pane with configurable ratio and sticky state', () => {
  const { rerender } = render(
    <SplitInspector>
      <SplitInspectorList>
        <button type="button">Item A</button>
      </SplitInspectorList>
      <SplitInspectorPane aria-label="Item details" sticky>
        <p>Selected content</p>
      </SplitInspectorPane>
    </SplitInspector>,
  );

  const root = screen
    .getByRole('button', { name: 'Item A' })
    .closest('[data-slot="split-inspector"]');
  const pane = screen.getByRole('region', { name: 'Item details' });

  expect(root?.getAttribute('data-ratio')).toBeNull();
  expect(pane.hasAttribute('data-sticky')).toBe(true);
  expect(screen.getByText('Selected content')).toBeDefined();

  rerender(
    <SplitInspector ratio="wide-detail">
      <SplitInspectorList>
        <button type="button">Item A</button>
      </SplitInspectorList>
      <SplitInspectorPane aria-label="Item details">
        <p>Updated content</p>
      </SplitInspectorPane>
    </SplitInspector>,
  );

  expect(root?.getAttribute('data-ratio')).toBe('wide-detail');
  expect(pane.hasAttribute('data-sticky')).toBe(false);
});
