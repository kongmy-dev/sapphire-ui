import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const specDir = import.meta.dir;
const cliVersion = '4.22.0';
const cliTimeoutMs = 180_000;
const shadcnDefaultRegistryVariable = 'REGISTRY_URL';

type State = {
  readonly work: string;
  readonly out: string;
  readonly app: string;
  readonly home: string;
  readonly port: number;
  readonly serverPid: number;
};

const serverSource = `
const dir = process.argv[2];
const server = Bun.serve({
  port: Number(process.argv[3]),
  async fetch(req) {
    const m = new URL(req.url).pathname.match(/^\\/r\\/([a-z0-9-]+\\.json)$/);
    const file = m ? Bun.file(dir + '/' + m[1]) : null;
    if (!file || !(await file.exists())) {
      return new Response('not found', { status: 404 });
    }
    return new Response(file, { headers: { 'content-type': 'application/json' } });
  },
});
console.log('ready on ' + server.port);
`;

function plainEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env)) {
    if (value !== undefined && name !== shadcnDefaultRegistryVariable) {
      env[name] = value;
    }
  }
  return env;
}

function cliEnv(home: string): Record<string, string> {
  return {
    ...plainEnv(),
    HOME: home,
    BUN_INSTALL_CACHE_DIR: join(homedir(), '.bun', 'install', 'cache'),
  };
}

function run(
  command: readonly string[],
  cwd: string,
  env: Record<string, string>,
) {
  const result = Bun.spawnSync([...command], {
    cwd,
    env,
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: cliTimeoutMs,
  });
  return {
    exitCode: result.exitCode,
    output: `${result.stdout.toString()}${result.stderr.toString()}`,
  };
}

function writeJson(path: string, data: unknown): void {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

const consumerPackage = {
  name: 'spike-consumer',
  private: true,
  type: 'module',
  dependencies: {
    react: '19.3.1',
    'react-dom': '19.3.1',
    tailwindcss: '4.1.14',
    '@tailwindcss/vite': '4.1.14',
    vite: '7.1.9',
  },
  devDependencies: {
    typescript: '6.0.3',
    '@types/react': '19.2.17',
    '@types/react-dom': '19.2.3',
  },
} as const;

const consumerTsconfig = {
  compilerOptions: {
    target: 'ES2023',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
    verbatimModuleSyntax: true,
    skipLibCheck: true,
    noEmit: true,
    paths: { '@/*': ['./src/*'] },
  },
  include: ['src'],
} as const;

const viteConfigSource = [
  "import { fileURLToPath } from 'node:url';",
  "import tailwindcss from '@tailwindcss/vite';",
  "import { defineConfig } from 'vite';",
  'export default defineConfig({',
  '  plugins: [tailwindcss()],',
  "  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },",
  '});',
  '',
].join('\n');

const mainSource = [
  "import { createRoot } from 'react-dom/client';",
  "import { Button } from '@/components/ui/button';",
  "import './index.css';",
  '',
  "const root = document.getElementById('root');",
  'if (root) {',
  '  createRoot(root).render(<Button variant="secondary">Go</Button>);',
  '}',
  '',
].join('\n');

const indexHtml =
  '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n';

function writeSourceFiles(app: string): void {
  mkdirSync(join(app, 'src'), { recursive: true });
  writeFileSync(join(app, 'src', 'index.css'), "@import 'tailwindcss';\n");
  writeFileSync(join(app, 'src', 'main.tsx'), mainSource);
  writeFileSync(
    join(app, 'src', 'vite-env.d.ts'),
    '/// <reference types="vite/client" />\n',
  );
  writeFileSync(join(app, 'index.html'), indexHtml);
}

function writeConfigFiles(app: string, port: number): void {
  writeJson(join(app, 'package.json'), consumerPackage);
  writeJson(join(app, 'tsconfig.json'), consumerTsconfig);
  writeFileSync(join(app, 'vite.config.ts'), viteConfigSource);
  writeFileSync(join(app, '.gitignore'), 'node_modules/\ndist/\n');
  writeJson(join(app, 'components.json'), {
    $schema: 'https://ui.shadcn.com/schema.json',
    style: 'new-york',
    rsc: false,
    tsx: true,
    tailwind: {
      config: '',
      css: 'src/index.css',
      baseColor: 'neutral',
      cssVariables: true,
    },
    aliases: {
      components: '@/components',
      ui: '@/components/ui',
      utils: '@/lib/utils',
      lib: '@/lib',
      hooks: '@/hooks',
    },
    registries: { '@sapphire': `http://127.0.0.1:${port}/r/{name}.json` },
  });
}

function stateFile(): string {
  return join(tmpdir(), 'spike-registry-state.json');
}

function isState(value: unknown): value is State {
  return (
    typeof value === 'object' &&
    value !== null &&
    'app' in value &&
    'home' in value &&
    'serverPid' in value
  );
}

function readState(): State {
  const parsed: unknown = JSON.parse(readFileSync(stateFile(), 'utf8'));
  if (!isState(parsed)) throw new Error('state file is not a State');
  return parsed;
}

async function isServing(port: number): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${port}/r/base.json`)).ok;
  } catch {
    return false;
  }
}

async function waitUntilServing(port: number): Promise<boolean> {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await isServing(port)) return true;
    await Bun.sleep(100);
  }
  return false;
}

async function prepare(): Promise<void> {
  const work = mkdtempSync(join(tmpdir(), 'spike-registry-'));
  const out = join(work, 'out');
  const app = join(work, 'app');
  const home = join(work, 'home');
  mkdirSync(home);
  const port = 40000 + Math.floor(Math.random() * 20000);
  const env = cliEnv(home);

  const build = run(
    [
      'bunx',
      '--bun',
      `shadcn@${cliVersion}`,
      'build',
      'src/registry.json',
      '-o',
      out,
    ],
    specDir,
    env,
  );
  console.log(build.output);
  if (build.exitCode !== 0) throw new Error('shadcn build failed');

  const serverFile = join(work, 'serve.ts');
  writeFileSync(serverFile, serverSource);
  const server = Bun.spawn(['bun', serverFile, out, String(port)], {
    stdout: 'ignore',
    stderr: 'ignore',
  });
  if (!(await waitUntilServing(port))) {
    server.kill();
    throw new Error(`registry server did not start on ${port}`);
  }

  writeSourceFiles(app);
  writeConfigFiles(app, port);
  const install = run(['bun', 'install', '--silent'], app, plainEnv());
  console.log(install.output);
  if (install.exitCode !== 0) throw new Error('consumer install failed');
  for (const git of [
    ['init', '-q'],
    ['add', '-A'],
    [
      '-c',
      'user.name=spike',
      '-c',
      'user.email=spike@example.invalid',
      'commit',
      '-qm',
      'scaffold',
    ],
  ]) {
    run(['git', ...git], app, plainEnv());
  }

  const state: State = { work, out, app, home, port, serverPid: server.pid };
  writeJson(stateFile(), state);
  console.log(JSON.stringify(state, null, 2));
  process.exit(0);
}

function stop(): void {
  const state = readState();
  process.kill(state.serverPid);
  rmSync(stateFile());
  console.log(`stopped ${state.serverPid}`);
}

function shadcn(args: readonly string[]): void {
  const state = readState();
  const result = run(
    ['bunx', '--bun', `shadcn@${cliVersion}`, ...args],
    state.app,
    cliEnv(state.home),
  );
  console.log(result.output);
  console.log(`exit=${result.exitCode}`);
}

const [command, ...rest] = Bun.argv.slice(2);
if (command === 'prepare') await prepare();
else if (command === 'stop') stop();
else if (command === 'shadcn') shadcn(rest);
else console.error('usage: bun run.ts prepare | shadcn <args> | stop');
