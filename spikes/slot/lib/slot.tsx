import {
  cloneElement,
  Fragment,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type Ref,
  use,
  useMemo,
} from 'react';

type SlotRef = Ref<HTMLElement> | undefined;
type SlotProps = HTMLAttributes<HTMLElement> & {
  ref?: SlotRef;
  children?: ReactNode;
};
type ElementProps = Record<string, unknown>;
type RefCleanup = ReturnType<typeof setRef>;

const lazyType = Symbol.for('react.lazy');
const handlerKey = /^on[A-Z]/;

function isFunction(value: unknown): value is (...args: unknown[]) => unknown {
  return typeof value === 'function';
}

function isRecord(value: unknown): value is ElementProps {
  return typeof value === 'object' && value !== null;
}

function isRef(value: unknown): value is Ref<HTMLElement> {
  return isFunction(value) || (isRecord(value) && 'current' in value);
}

function isLazyReference(
  value: unknown,
): value is { _payload: PromiseLike<ReactNode> } {
  return (
    isRecord(value) &&
    value.$$typeof === lazyType &&
    isRecord(value._payload) &&
    'then' in value._payload
  );
}

function unwrapLazy(node: ReactNode): ReactNode {
  let current = node;
  while (isLazyReference(current)) current = use(current._payload);
  return current;
}

function setRef(ref: SlotRef, node: HTMLElement | null) {
  if (typeof ref === 'function') return ref(node);
  if (ref) ref.current = node;
}

function composeRefs(first: SlotRef, second: SlotRef) {
  const refs = [first, second];
  return (node: HTMLElement | null) => {
    const cleanups: RefCleanup[] = refs.map((ref) => setRef(ref, node));
    if (!cleanups.some(isFunction)) return;
    return () =>
      refs.forEach((ref, index) => {
        const cleanup = cleanups[index];
        if (isFunction(cleanup)) cleanup();
        else setRef(ref, null);
      });
  };
}

function mergeDescribedBy(...values: unknown[]) {
  const ids = new Set(
    values.flatMap((value) =>
      typeof value === 'string' ? value.trim().split(/\s+/) : [],
    ),
  );
  ids.delete('');
  return ids.size > 0 ? [...ids].join(' ') : undefined;
}

function mergeProps(
  slotProps: ElementProps,
  childProps: ElementProps,
): ElementProps {
  const merged: ElementProps = { ...childProps };
  for (const key of Object.keys(childProps)) {
    const slotValue = slotProps[key];
    const childValue = childProps[key];
    if (handlerKey.test(key)) {
      if (isFunction(slotValue) && isFunction(childValue)) {
        merged[key] = (...args: unknown[]) => {
          const result = childValue(...args);
          slotValue(...args);
          return result;
        };
      } else if (slotValue) merged[key] = slotValue;
    } else if (key === 'style') {
      merged[key] = {
        ...(isRecord(slotValue) ? slotValue : {}),
        ...(isRecord(childValue) ? childValue : {}),
      };
    } else if (key === 'className') {
      merged[key] = [slotValue, childValue].filter(Boolean).join(' ');
    } else if (key === 'aria-describedby') {
      merged[key] = mergeDescribedBy(childValue, slotValue);
    }
  }
  return { ...slotProps, ...merged };
}

export function Slot({ children: rawChildren, ref, ...slotProps }: SlotProps) {
  const children = unwrapLazy(rawChildren);
  const child = isValidElement<ElementProps>(children) ? children : null;
  const childRef = child && isRef(child.props.ref) ? child.props.ref : null;
  const composedRef = useMemo(
    () => composeRefs(ref, childRef),
    [ref, childRef],
  );

  if (!child) {
    if (children || children === 0) {
      throw new Error(
        'Slot failed to slot onto its children. Expected a single React element child.',
      );
    }
    return children;
  }

  const merged = mergeProps(slotProps, child.props);
  if (ref && child.type !== Fragment) merged.ref = composedRef;
  return cloneElement(child, merged);
}
