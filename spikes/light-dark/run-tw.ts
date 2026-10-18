import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext } from "@playwright/test";
import {
  type Cell,
  emulations,
  engines,
  type Job,
  judge,
  keyOf,
  printDetails,
  printMatrix,
  printSummary,
  readColors,
  viewport,
} from "./measure.ts";
import { pages, twProbes } from "./pages.ts";
import { matchingRules } from "./rules.ts";
import { appCss, type TwVariant, twVariants } from "./tw-variants.ts";

const root = import.meta.dirname;
const origin = "http://localhost:4299";
const variantNames = twVariants.map((variant) => variant.name);
const tokenRules = /light-dark|lightningcss|data-theme|\.dark|bg-card|bg-background|color-scheme|prefers-color-scheme/;

const jobs: Job[] = emulations.flatMap((emu) =>
  variantNames.flatMap((variant) => pages.map((page) => ({ variant, page: page.name, emu }))),
);
const pageRoots = new Map(pages.map((page) => [page.name, page.root]));
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const reachable = (url: string) => fetch(url).then((r) => r.ok, () => false);

async function ready(url: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await reachable(url)) return;
    await sleep(300);
  }
  throw new Error(`not ready: ${url}`);
}

function build(variant: TwVariant) {
  console.log(`$ TW_OUT=${variant.name} TW_BUILD='${JSON.stringify(variant.build)}' bunx vite build   (tokens=${variant.tokens} mapping=${variant.mapping})`);
  writeFileSync(join(root, "tw", "app.css"), appCss(variant));
  const done = spawnSync("bunx", ["vite", "build", "--logLevel", "warn"], {
    cwd: root,
    env: { ...process.env, TW_OUT: variant.name, TW_BUILD: JSON.stringify(variant.build) },
    stdio: "inherit",
  });
  if (done.status !== 0) throw new Error(`build failed: ${variant.name}`);
}

function printBuiltRules(variant: string) {
  const assets = join(root, "dist-tw", variant, "assets");
  const file = join(assets, readdirSync(assets).find((name) => name.endsWith(".css")) as string);
  const text = readFileSync(file, "utf8");
  const count = (needle: string) => text.split(needle).length - 1;
  console.log(
    `\n--- dist-tw/${variant}/assets/*.css : ${text.length} bytes, light-dark( x${count("light-dark(")}, --lightningcss x${count("--lightningcss")}; rules touching tokens (top-level, in file order) ---`,
  );
  matchingRules(file, tokenRules).forEach((rule) => console.log(rule));
}

async function measureCell(context: BrowserContext, job: Job): Promise<Cell> {
  const tab = await context.newPage();
  await tab.goto(`${origin}/${job.variant}/${job.page}.html`);
  const probes = twProbes(pageRoots.get(job.page)!, job.emu);
  const got = await readColors(tab, probes.map((probe) => probe.sel));
  await tab.close();
  return { bad: judge(probes, got), got };
}

async function measureEngine(engineName: string, results: Map<string, Cell>): Promise<string> {
  const browser = await engines[engineName].launch();
  const contexts = new Map<string, BrowserContext>();
  for (const emu of emulations) contexts.set(emu, await browser.newContext({ colorScheme: emu, viewport }));
  for (const job of jobs) results.set(keyOf(job, engineName), await measureCell(contexts.get(job.emu)!, job));
  const version = `${engineName} ${browser.version()}`;
  await browser.close();
  return version;
}

async function main() {
  rmSync(join(root, "dist-tw"), { recursive: true, force: true });
  twVariants.forEach(build);
  console.log("$ bunx vite preview --port 4299 --strictPort");
  const preview: ChildProcess = spawn("bunx", ["vite", "preview", "--port", "4299", "--strictPort"], {
    cwd: root,
    stdio: "ignore",
    detached: true,
  });
  try {
    await ready(`${origin}/${variantNames[0]}/p1.html`);
    const results = new Map<string, Cell>();
    const versions: string[] = [];
    for (const engineName of Object.keys(engines)) versions.push(await measureEngine(engineName, results));
    console.log(`\nengines: ${versions.join(" | ")}`);
    variantNames.forEach(printBuiltRules);
    printMatrix("TAILWIND APP MATRIX (vite build + vite preview; bg-background / bg-card utilities, body)", jobs, results);
    printSummary(jobs, results);
    printDetails(jobs, results);
  } finally {
    if (preview.pid) process.kill(-preview.pid, "SIGTERM");
  }
}

await main();
