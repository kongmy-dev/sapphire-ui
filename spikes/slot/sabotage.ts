type Mutation = { label: string; from: string; to: string };

const target = `${import.meta.dir}/lib/slot.tsx`;
const original = await Bun.file(target).text();
const { CLAUDECODE: _agent, AI_AGENT: _ai, ...env } = process.env;

const mutations: readonly Mutation[] = [
  {
    label: 'M1 handler order swapped (slot first)',
    from: 'const result = childValue(...args);\n          slotValue(...args);\n          return result;',
    to: 'slotValue(...args);\n          const result = childValue(...args);\n          return result;',
  },
  {
    label: 'M2 handler returns the slot result',
    from: 'const result = childValue(...args);\n          slotValue(...args);\n          return result;',
    to: 'childValue(...args);\n          return slotValue(...args);',
  },
  {
    label: 'M3 style: child replaces slot',
    from: '...(isRecord(slotValue) ? slotValue : {}),\n        ...(isRecord(childValue) ? childValue : {}),',
    to: '...(isRecord(childValue) ? childValue : {}),',
  },
  {
    label: 'M4 className: child first',
    from: '[slotValue, childValue].filter(Boolean)',
    to: '[childValue, slotValue].filter(Boolean)',
  },
  {
    label: 'M5 aria-describedby: slot ids first',
    from: 'mergeDescribedBy(childValue, slotValue)',
    to: 'mergeDescribedBy(slotValue, childValue)',
  },
  {
    label: 'M6 aria-describedby: empty ids kept',
    from: "  ids.delete('');\n",
    to: '',
  },
  {
    label: 'M7 ref: child ref dropped from the composition',
    from: 'const refs = [first, second];',
    to: 'const refs = [first];',
  },
  {
    label: 'M8 ref: composed ref rebuilt every render',
    from: 'const composedRef = useMemo(\n    () => composeRefs(ref, childRef),\n    [ref, childRef],\n  );',
    to: 'const composedRef = composeRefs(ref, childRef);',
  },
  {
    label: 'M9 falsy children throw',
    from: 'if (children || children === 0) {',
    to: 'if (true) {',
  },
  {
    label: 'M10 lazy unwrap removed',
    from: 'const children = unwrapLazy(rawChildren);',
    to: 'const children = rawChildren;',
  },
  {
    label: 'M11 ref set on a Fragment child too',
    from: 'if (ref && child.type !== Fragment) merged.ref = composedRef;',
    to: 'if (ref) merged.ref = composedRef;',
  },
  {
    label: 'M12 ref cleanup functions ignored',
    from: 'if (!cleanups.some(isFunction)) return;',
    to: 'return;',
  },
  {
    label: 'M13 the number 0 renders instead of throwing',
    from: 'if (children || children === 0) {',
    to: 'if (children) {',
  },
  {
    label: 'M14 an array holding one element is accepted',
    from: 'const child = isValidElement<ElementProps>(children) ? children : null;',
    to: 'const child = isValidElement<ElementProps>(children) ? children : Array.isArray(children) && children.length === 1 && isValidElement<ElementProps>(children[0]) ? children[0] : null;',
  },
  {
    label: 'M15 aria-describedby: child value wins, no merge',
    from: 'merged[key] = mergeDescribedBy(childValue, slotValue);',
    to: 'merged[key] = childValue;',
  },
];

function failCount(files: readonly string[]): number {
  const proc = Bun.spawnSync(['bun', 'test', ...files], {
    cwd: import.meta.dir,
    env,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const text = `${proc.stdout}\n${proc.stderr}`;
  return Number(/^\s*(\d+) fail$/m.exec(text)?.[1] ?? 0);
}

try {
  for (const { label, from, to } of mutations) {
    if (!original.includes(from)) {
      console.log(`${label}: PATTERN NOT FOUND`);
      continue;
    }
    await Bun.write(target, original.replace(from, to));
    const ported = failCount(['slot.test.tsx']);
    const all = failCount([]);
    console.log(
      `${label}: full suite ${all} fail, ported suite alone (slot.test.tsx) ${ported} fail`,
    );
  }
} finally {
  await Bun.write(target, original);
}
