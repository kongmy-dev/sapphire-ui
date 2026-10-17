import './happydom.ts';

type Install = () => void;

const names = (value: string | undefined) =>
  (value ?? '').split(',').filter(Boolean);

const noop = () => {};

const ablations: Record<string, Install> = {
  ResizeObserver: () => Reflect.deleteProperty(globalThis, 'ResizeObserver'),
  IntersectionObserver: () =>
    Reflect.deleteProperty(globalThis, 'IntersectionObserver'),
  PointerEvent: () => Reflect.deleteProperty(globalThis, 'PointerEvent'),
  DOMRect: () => Reflect.deleteProperty(globalThis, 'DOMRect'),
  matchMedia: () => Reflect.deleteProperty(globalThis, 'matchMedia'),
  hasPointerCapture: () =>
    Reflect.deleteProperty(Element.prototype, 'hasPointerCapture'),
  setPointerCapture: () =>
    Reflect.deleteProperty(Element.prototype, 'setPointerCapture'),
  releasePointerCapture: () =>
    Reflect.deleteProperty(Element.prototype, 'releasePointerCapture'),
  scrollIntoView: () =>
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView'),
};

class ObserverStub {
  observe = noop;
  unobserve = noop;
  disconnect = noop;
  takeRecords = () => [];
}

class PointerEventPolyfill extends MouseEvent {
  pointerId: number;
  pointerType: string;
  isPrimary: boolean;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
    this.pointerType = init.pointerType ?? '';
    this.isPrimary = init.isPrimary ?? false;
  }
}

const polyfills: Record<string, Install> = {
  ResizeObserver: () => Reflect.set(globalThis, 'ResizeObserver', ObserverStub),
  IntersectionObserver: () =>
    Reflect.set(globalThis, 'IntersectionObserver', ObserverStub),
  PointerEvent: () =>
    Reflect.set(globalThis, 'PointerEvent', PointerEventPolyfill),
  DOMRect: () =>
    Reflect.set(
      globalThis,
      'DOMRect',
      class {
        constructor(
          public x = 0,
          public y = 0,
          public width = 0,
          public height = 0,
        ) {}
        get top() {
          return this.y;
        }
        get left() {
          return this.x;
        }
        get right() {
          return this.x + this.width;
        }
        get bottom() {
          return this.y + this.height;
        }
      },
    ),
  matchMedia: () =>
    Reflect.set(globalThis, 'matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: noop,
      removeEventListener: noop,
      addListener: noop,
      removeListener: noop,
      dispatchEvent: () => false,
    })),
  hasPointerCapture: () =>
    Reflect.set(Element.prototype, 'hasPointerCapture', () => false),
  setPointerCapture: () =>
    Reflect.set(Element.prototype, 'setPointerCapture', noop),
  releasePointerCapture: () =>
    Reflect.set(Element.prototype, 'releasePointerCapture', noop),
  scrollIntoView: () => Reflect.set(Element.prototype, 'scrollIntoView', noop),
};

const focusableClasses = [
  HTMLElement,
  HTMLButtonElement,
  HTMLInputElement,
  HTMLAnchorElement,
  HTMLTextAreaElement,
  HTMLSelectElement,
];

const sabotage: Record<string, Install> = {
  tabIndex: () => {
    for (const type of focusableClasses) {
      Object.defineProperty(type.prototype, 'tabIndex', {
        configurable: true,
        get: () => -1,
        set: noop,
      });
    }
  },
  pointerdown: () =>
    document.addEventListener(
      'pointerdown',
      (event) => event.stopImmediatePropagation(),
      true,
    ),
  escape: () =>
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') event.stopImmediatePropagation();
      },
      true,
    ),
};

for (const name of names(process.env.ABLATE)) ablations[name]();
for (const name of names(process.env.POLYFILL)) polyfills[name]();
for (const name of names(process.env.SABOTAGE)) sabotage[name]();
