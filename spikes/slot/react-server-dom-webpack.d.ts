declare module 'react-server-dom-webpack/server.browser' {
  import type { ReactNode } from 'react';

  export function renderToReadableStream(
    model: ReactNode,
    bundlerConfig: Record<string, never>,
  ): ReadableStream<Uint8Array>;
}
