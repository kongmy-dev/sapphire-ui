import { Slot as RadixSlot } from '@radix-ui/react-slot';
import { makeBadge, makeButton } from './fixtures';
import { Slot as LibSlot } from './lib/slot';

Object.assign(globalThis, {
  __webpack_require__: Object.assign(() => ({}), {
    u: () => '',
    e: () => Promise.resolve(),
    m: {},
    c: {},
  }),
  __webpack_chunk_load__: () => Promise.resolve(),
});
const { renderToReadableStream } = await import(
  'react-server-dom-webpack/server.browser'
);

const allSlots = { radix: RadixSlot, lib: LibSlot };
const only = process.env.ONLY;
const slots = Object.fromEntries(
  Object.entries(allSlots).filter(([name]) => !only || name === only),
);

async function flight(node: Parameters<typeof renderToReadableStream>[0]) {
  const stream = renderToReadableStream(node, {});
  return await new Response(stream).text();
}

const outputs: Record<string, string> = {};
for (const [name, Slot] of Object.entries(slots)) {
  const Button = makeButton(Slot);
  const Badge = makeBadge(Slot);
  outputs[name] = await flight(
    <div>
      <Button asChild className="c" variant="ghost">
        <a className="l" href="/docs">
          Docs
        </a>
      </Button>
      <Badge asChild className="b" style={{ color: 'red' }}>
        <a href="/s" style={{ width: '1px' }}>
          Live
        </a>
      </Badge>
    </div>,
  );
  console.log(`--- ${name}`);
  console.log(outputs[name]);
}
const withoutNullRef = (text: string | undefined) =>
  text?.replaceAll(',"ref":null', '');
console.log(`identical payloads: ${outputs.radix === outputs.lib}`);
console.log(
  `identical payloads once radix's "ref":null is dropped: ${withoutNullRef(outputs.radix) === withoutNullRef(outputs.lib)}`,
);
process.exit(0);
