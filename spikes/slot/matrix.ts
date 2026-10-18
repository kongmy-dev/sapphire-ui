type Status = 'pass' | 'fail' | 'skip';
type Side = 'radix' | 'lib';
type Row = { radix?: Status; lib?: Status };

const statusLine = /^\((pass|fail|skip)\) (.*?)(?: \[[\d.]+ms\])?$/;
const groups = [
  {
    title: 'A. upstream cases, run against both slots',
    prefix: /^(radix|lib) > /,
  },
  {
    title: 'B. upstream Slottable cases, radix only',
    prefix: /^(radix) Slottable \(not implemented by lib\/slot\) > /,
  },
  { title: 'C. added cases, run once per slot', prefix: /^(radix|lib): / },
] as const;

function runTests(): string {
  const { CLAUDECODE: _agent, AI_AGENT: _ai, ...env } = process.env;
  const proc = Bun.spawnSync(['bun', 'test'], {
    cwd: import.meta.dir,
    env,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return `${proc.stdout}\n${proc.stderr}`;
}

function isStatus(value: string | undefined): value is Status {
  return value === 'pass' || value === 'fail' || value === 'skip';
}

function isSide(value: string | undefined): value is Side {
  return value === 'radix' || value === 'lib';
}

const text = runTests();
const tables = groups.map(() => new Map<string, Row>());
const comparisons = new Map<string, Status>();

for (const line of text.split('\n')) {
  const match = statusLine.exec(line);
  const status = match?.[1];
  const name = match?.[2];
  if (!name || !isStatus(status)) continue;
  const index = groups.findIndex((group) => group.prefix.test(name));
  const group = groups[index];
  const table = tables[index];
  const prefix = group?.prefix.exec(name);
  const side = prefix?.[1];
  if (!group || !table || !prefix || !isSide(side)) {
    comparisons.set(name, status);
    continue;
  }
  const key = name.slice(prefix[0].length);
  table.set(key, { ...table.get(key), [side]: status });
}

const cell = (value: Status | undefined) =>
  value ? value.toUpperCase() : 'n/a';
let failures = 0;
for (const [index, group] of groups.entries()) {
  const table = tables[index] ?? new Map<string, Row>();
  const rows = [...table.values()];
  const count = (side: Side) =>
    rows.filter((row) => row[side] === 'pass').length;
  failures += rows.filter(
    (row) => row.radix === 'fail' || row.lib === 'fail',
  ).length;
  console.log(
    `${group.title}: ${rows.length} rows, radix pass ${count('radix')}, lib pass ${count('lib')}`,
  );
  console.log('radix lib   case');
  for (const [key, row] of table) {
    console.log(
      `${cell(row.radix).padEnd(5)} ${cell(row.lib).padEnd(5)} ${key}`,
    );
  }
  console.log('');
}
const comparisonPass = [...comparisons.values()].filter(
  (s) => s === 'pass',
).length;
failures += comparisons.size - comparisonPass;
console.log(
  `D. added comparisons, one run each (both slots inside): ${comparisons.size} rows, pass ${comparisonPass}`,
);
for (const [key, status] of comparisons)
  console.log(`${cell(status).padEnd(5)} ${key}`);
console.log('');
console.log(
  text
    .split('\n')
    .filter((l) => /^\s*\d+ (pass|fail)$|^Ran /.test(l))
    .join('\n'),
);
process.exit(failures === 0 ? 0 : 1);
