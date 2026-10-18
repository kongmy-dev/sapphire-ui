import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from './button';

test('a secondary button renders its variant as a data attribute', () => {
  const markup = renderToStaticMarkup(<Button variant="secondary">Go</Button>);
  expect(markup).toBe(
    '<button class="sp-button" data-variant="secondary">Go</button>',
  );
});
