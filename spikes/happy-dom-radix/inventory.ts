import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register();

const api: Record<string, () => unknown> = {
  ResizeObserver: () => typeof ResizeObserver,
  IntersectionObserver: () => typeof IntersectionObserver,
  MutationObserver: () => typeof MutationObserver,
  PointerEvent: () => typeof PointerEvent,
  DOMRect: () => typeof DOMRect,
  CustomEvent: () => typeof CustomEvent,
  FocusEvent: () => typeof FocusEvent,
  matchMedia: () => typeof window.matchMedia,
  'Element#hasPointerCapture': () => typeof Element.prototype.hasPointerCapture,
  'Element#setPointerCapture': () => typeof Element.prototype.setPointerCapture,
  'Element#releasePointerCapture': () =>
    typeof Element.prototype.releasePointerCapture,
  'Element#scrollIntoView': () => typeof Element.prototype.scrollIntoView,
  'Element#getAnimations': () => typeof Element.prototype.getAnimations,
  'Document#elementFromPoint': () => typeof document.elementFromPoint,
  'Document#createTreeWalker': () => typeof document.createTreeWalker,
  getComputedStyle: () => typeof window.getComputedStyle,
  visualViewport: () => typeof window.visualViewport,
  'CSS.supports': () => typeof CSS?.supports,
  requestAnimationFrame: () => typeof requestAnimationFrame,
  MessageChannel: () => typeof MessageChannel,
};

const behaviour: Record<string, () => unknown> = {
  'tabIndex of button': () => document.createElement('button').tabIndex,
  'tabIndex of input': () => document.createElement('input').tabIndex,
  'tabIndex of a[href]': () => {
    const a = document.createElement('a');
    a.setAttribute('href', '#');
    return a.tabIndex;
  },
  'tabIndex of div': () => document.createElement('div').tabIndex,
  'tabIndex of div[tabindex=0]': () => {
    const d = document.createElement('div');
    d.setAttribute('tabindex', '0');
    return d.tabIndex;
  },
  getBoundingClientRect: () => {
    const r = document.createElement('div').getBoundingClientRect();
    return `${r.width}x${r.height}`;
  },
  'computed pointer-events inherited': () => {
    document.body.style.pointerEvents = 'none';
    const child = document.createElement('div');
    document.body.appendChild(child);
    const value = getComputedStyle(child).pointerEvents;
    document.body.style.pointerEvents = '';
    child.remove();
    return value;
  },
  'computed animationName': () => getComputedStyle(document.body).animationName,
  'computed visibility': () => getComputedStyle(document.body).visibility,
  'computed display': () =>
    getComputedStyle(document.createElement('div')).display,
  'style tag attribute selector + !important': () => {
    const style = document.createElement('style');
    style.textContent = 'body[data-x] { overflow: hidden !important; }';
    document.head.appendChild(style);
    document.body.setAttribute('data-x', '1');
    const value = getComputedStyle(document.body).overflow;
    document.body.removeAttribute('data-x');
    style.remove();
    return value;
  },
  'focus() fires focusin': () => {
    const button = document.createElement('button');
    document.body.appendChild(button);
    const seen: string[] = [];
    document.addEventListener('focusin', () => seen.push('focusin'), {
      once: true,
    });
    button.addEventListener('focus', () => seen.push('focus'), { once: true });
    button.focus();
    const result = seen.join(',');
    button.remove();
    return result;
  },
  'window.innerWidth/innerHeight': () =>
    `${window.innerWidth}x${window.innerHeight}`,
  'navigator.userAgent': () => navigator.userAgent,
};

for (const [name, probe] of Object.entries(api)) {
  console.log(`api       ${name.padEnd(32)} ${String(probe())}`);
}
for (const [name, probe] of Object.entries(behaviour)) {
  let value: unknown;
  try {
    value = probe();
  } catch (error) {
    value = `THROWS ${(error as Error).message}`;
  }
  console.log(`behaviour ${name.padEnd(42)} ${String(value)}`);
}
