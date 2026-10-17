const apis = [
  'ResizeObserver',
  'IntersectionObserver',
  'PointerEvent',
  'DOMRect',
  'matchMedia',
  'hasPointerCapture',
  'setPointerCapture',
  'releasePointerCapture',
  'scrollIntoView',
];

type Failure = { test: string; error: string };

type Run = {
  pass: number;
  fail: number;
  wallMs: number;
  reportedMs: number;
  failures: Failure[];
};

const statusLine = /^\((pass|fail|skip|todo)\) (.*?)(?: \[[\d.]+ms\])?$/;
const errorLine = /^(\w*Error|error)\b.*:/;

function parseFailures(lines: string[]): Failure[] {
  const failures: Failure[] = [];
  let block: string[] = [];
  for (const line of lines) {
    const status = statusLine.exec(line);
    if (!status) {
      block.push(line);
      continue;
    }
    const error =
      block.find((l) => errorLine.test(l)) ?? block.find((l) => l.trim()) ?? '';
    const test = status[2].replace(/^.*? > /, '');
    if (status[1] === 'fail' && !failures.some((f) => f.test === test))
      failures.push({ test, error: error.trim() });
    block = [];
  }
  return failures;
}

function run(
  env: Record<string, string>,
  args: string[] = [],
  preload = ['--preload', './experiment.ts'],
): Run {
  const { CLAUDECODE: _agent, AI_AGENT: _ai, ...base } = process.env;
  const started = performance.now();
  const proc = Bun.spawnSync(['bun', 'test', ...preload, ...args], {
    cwd: import.meta.dir,
    env: { ...base, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const wallMs = performance.now() - started;
  const text = `${proc.stdout}\n${proc.stderr}`;
  const count = (word: string) =>
    Number(new RegExp(`^\\s*(\\d+) ${word}$`, 'm').exec(text)?.[1] ?? 0);
  const reported = /Ran \d+ tests? across \d+ files?\. \[([\d.]+)ms\]/.exec(
    text,
  );
  return {
    pass: count('pass'),
    fail: count('fail'),
    wallMs,
    reportedMs: Number(reported?.[1] ?? Number.NaN),
    failures: parseFailures(text.split('\n')),
  };
}

function print(label: string, result: Run) {
  console.log(`${label}: ${result.pass} pass, ${result.fail} fail`);
  for (const f of result.failures)
    console.log(`    FAIL ${f.test}\n         ${f.error}`);
}

function matrix() {
  print('baseline (no ablation, no polyfill)', run({}));
  const ablated = apis.map((api) => ({ api, result: run({ ABLATE: api }) }));
  for (const { api, result } of ablated) print(`ablate ${api}`, result);
  print('ablate ALL', run({ ABLATE: apis.join(',') }));
  for (const { api } of ablated.filter(({ result }) => result.fail > 0)) {
    print(
      `ablate ${api} + polyfill ${api}`,
      run({ ABLATE: api, POLYFILL: api }),
    );
  }
  print(
    'ablate ALL + polyfill ALL',
    run({ ABLATE: apis.join(','), POLYFILL: apis.join(',') }),
  );
}

function sabotage() {
  for (const kind of ['tabIndex', 'pointerdown', 'escape'])
    print(`sabotage ${kind}`, run({ SABOTAGE: kind }));
}

function timeFiles(label: string, files: string[], count: number) {
  const runs = Array.from({ length: count }, () => run({}, files, []));
  const sorted = (key: 'wallMs' | 'reportedMs') =>
    runs.map((r) => r[key]).sort((a, b) => a - b);
  const median = (xs: number[]) => xs[Math.floor(xs.length / 2)];
  const wall = sorted('wallMs');
  const reported = sorted('reportedMs');
  console.log(
    `${label}: ${runs.length} runs, results ${runs.map((r) => `${r.pass}p/${r.fail}f`).join(' ')}`,
  );
  console.log(
    `  wall ms (spawn to exit): min ${wall[0].toFixed(0)} median ${median(wall).toFixed(0)} max ${wall.at(-1)?.toFixed(0)}`,
  );
  console.log(
    `  bun-reported ms: min ${reported[0]} median ${median(reported)} max ${reported.at(-1)}`,
  );
}

function time(count: number) {
  timeFiles(
    'dialog + probes (16 tests)',
    ['./dialog.test.tsx', './probes.test.tsx'],
    count,
  );
  timeFiles('all three files (23 tests)', [], count);
}

const mode = process.argv[2] ?? 'matrix';
if (mode === 'time') time(Number(process.argv[3] ?? 7));
else if (mode === 'sabotage') sabotage();
else matrix();
