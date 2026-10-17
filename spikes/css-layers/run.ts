import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, type BrowserType, chromium, firefox, webkit } from "@playwright/test";
import { caseNames, fixtureFile, page, staticNames, variants } from "./matrix.ts";

const engines: Record<string, BrowserType> = { chromium, firefox, webkit };
const modeNames = ["dev", "build"];

type Pair = { padding: string; bg: string };
type Snapshot = {
  plain: Pair;
  utility: Pair;
  unlayered: Pair;
  ref: Pair;
  layers: string;
  sheets: number;
};
type Cell = { failed: string[]; snap: Snapshot };
type Job = { mode: string; name: string; url: string };

const jobs: Job[] = [
  ...caseNames.map((name) => ({ mode: "dev", name, url: `http://localhost:5199/${name}/index.html` })),
  ...caseNames.map((name) => ({ mode: "build", name, url: `http://localhost:4199/${name}/index.html` })),
  ...staticNames.map((name) => ({ mode: "build", name, url: `http://localhost:4199/static/${name}.html` })),
];

const root = import.meta.dirname;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const reachable = (url: string) => fetch(url).then((r) => r.ok, () => false);
const links = (...files: string[]) =>
  files.map((file) => `<link rel="stylesheet" href="./${file}.css" />`).join("\n    ");

function start(args: string[]): ChildProcess {
  console.log(`$ bunx vite ${args.join(" ")}`);
  return spawn("bunx", ["vite", ...args], { cwd: root, stdio: "ignore", detached: true });
}

function stop(child: ChildProcess) {
  if (child.pid) process.kill(-child.pid, "SIGTERM");
}

async function ready(url: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await reachable(url)) return;
    await sleep(300);
  }
  throw new Error(`not ready: ${url}`);
}

function build(name: string) {
  console.log(`$ CASE=${name} bunx vite build`);
  const done = spawnSync("bunx", ["vite", "build", "--logLevel", "warn"], {
    cwd: root,
    env: { ...process.env, CASE: name },
    stdio: "inherit",
  });
  if (done.status !== 0) throw new Error(`build failed: ${name}`);
}

function prepareStatic() {
  const dir = join(root, "dist", "static");
  const assets = join(root, "dist", "tailwind-only", "assets");
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(assets, readdirSync(assets).find((f) => f.endsWith(".css")) as string), join(dir, "tailwind.css"));
  for (const variant of variants) {
    copyFileSync(join(root, "fixtures", fixtureFile[variant]), join(dir, `${variant}.css`));
    writeFileSync(join(dir, `${variant}-S1.html`), page(links(variant, "tailwind")));
    writeFileSync(join(dir, `${variant}-S2.html`), page(links("tailwind", variant)));
  }
}

function snapshot(): Snapshot {
  const read = (id: string): Pair => {
    const style = getComputedStyle(document.getElementById(id) as Element);
    return { padding: style.paddingTop, bg: style.backgroundColor };
  };
  const inner = (rule: CSSRule): CSSRule[] =>
    "cssRules" in rule ? Array.from((rule as CSSGroupingRule).cssRules) : [];
  const names = (rule: CSSRule): string[] => {
    if (rule instanceof CSSLayerStatementRule) return rule.nameList;
    const own = rule instanceof CSSLayerBlockRule ? [rule.name] : [];
    return [...own, ...inner(rule).flatMap(names)];
  };
  const rules = Array.from(document.styleSheets).flatMap((sheet) => Array.from(sheet.cssRules));
  return {
    plain: read("plain"),
    utility: read("utility"),
    unlayered: read("unlayered"),
    ref: read("utility-ref"),
    layers: [...new Set(rules.flatMap(names))].join(","),
    sheets: document.styleSheets.length,
  };
}

const checks: [string, (m: Snapshot) => boolean][] = [
  [
    "sp",
    (m) => m.plain.padding === "9px" && m.plain.bg === "rgb(0, 0, 128)" && m.unlayered.padding === "9px",
  ],
  ["util", (m) => m.utility.padding === "32px" && m.utility.bg === m.ref.bg],
  ["app", (m) => m.unlayered.bg === "rgb(255, 0, 0)"],
];

const judge = (m: Snapshot): string[] =>
  m.ref.padding !== "32px"
    ? ["control"]
    : checks.filter(([, ok]) => !ok(m)).map(([name]) => name);

async function measureCell(browser: Browser, url: string): Promise<Snapshot> {
  const context = await browser.newContext();
  const tab = await context.newPage();
  await tab.goto(url, { waitUntil: "load" });
  await tab
    .waitForFunction(() => document.styleSheets.length > 0, null, { timeout: 5000 })
    .catch(() => undefined);
  await tab.waitForLoadState("networkidle");
  const snap = await tab.evaluate(snapshot);
  await context.close();
  return snap;
}

async function measureEngine(engineName: string, results: Map<string, Cell>): Promise<string> {
  const browser = await engines[engineName].launch();
  const version = `${engineName} ${browser.version()}`;
  for (const { mode, name, url } of jobs) {
    const snap = await measureCell(browser, url);
    results.set(`${name}|${mode}|${engineName}`, { failed: judge(snap), snap });
  }
  await browser.close();
  return version;
}

const pad = (text: string, width: number) => text.padEnd(width);
const label = (cell?: Cell) => (!cell ? "n/a" : cell.failed.length === 0 ? "PASS" : `FAIL:${cell.failed.join("+")}`);
const columns = modeNames.flatMap((mode) => Object.keys(engines).map((engine) => ({ mode, engine })));
const cellAt = (results: Map<string, Cell>, name: string, mode: string, engine: string) =>
  results.get(`${name}|${mode}|${engine}`);

function printMatrix(results: Map<string, Cell>) {
  console.log("\nMATRIX (file-order x mode x engine). A-D requested; S1,S2 supplementary: prebuilt static <link> files, build mode only; control-* is a negative control (unlayered .sp-button) and is expected to FAIL");
  console.log(pad("case", 12) + columns.map((c) => pad(`${c.mode}/${c.engine}`, 24)).join(""));
  for (const name of [...caseNames, ...staticNames]) {
    const row = columns.map((c) => pad(label(cellAt(results, name, c.mode, c.engine)), 24));
    console.log(pad(name, 12) + row.join(""));
  }
}

function printLayers(results: Map<string, Cell>) {
  console.log("\nEFFECTIVE LAYER ORDER (first appearance in the live CSSOM; engines joined by |)");
  for (const { mode, name } of jobs) {
    const orders = new Set(Object.keys(engines).map((e) => (cellAt(results, name, mode, e) as Cell).snap.layers));
    console.log(`${pad(name, 12)}${pad(mode, 7)}${[...orders].join("  |  ")}`);
  }
}

function describe(key: string, cell: Cell): string {
  const { plain, utility, unlayered, ref } = cell.snap;
  const show = (p: Pair) => `${p.padding}/${p.bg}`;
  return `${key} ${label(cell)} plain=${show(plain)} utility=${show(utility)} unlayered=${show(unlayered)} ref=${show(ref)}`;
}

function printFailures(results: Map<string, Cell>) {
  console.log("\nMEASURED VALUES FOR FAILING OR ERRORED CELLS");
  [...results]
    .filter(([, cell]) => cell.failed.length > 0)
    .forEach(([key, cell]) => console.log(describe(key, cell)));
}

function printSummary(results: Map<string, Cell>) {
  const cells = [...results.values()];
  const passed = cells.filter((c) => c.failed.length === 0).length;
  console.log(`\ncells: ${cells.length}, pass: ${passed}, fail: ${cells.length - passed}`);
  console.log(`\nsample (layered-A dev chromium): ${describe("", cellAt(results, "layered-A", "dev", "chromium") as Cell)}`);
}

async function main() {
  rmSync(join(root, "dist"), { recursive: true, force: true });
  [...caseNames, "tailwind-only"].forEach(build);
  prepareStatic();
  const servers = [start(["--port", "5199", "--strictPort"]), start(["preview", "--port", "4199", "--strictPort"])];
  try {
    await ready(jobs[0].url);
    await ready(jobs[caseNames.length].url);
    const results = new Map<string, Cell>();
    const versions: string[] = [];
    for (const engineName of Object.keys(engines)) versions.push(await measureEngine(engineName, results));
    console.log(`\nengines: ${versions.join(" | ")}`);
    printMatrix(results);
    printLayers(results);
    printFailures(results);
    printSummary(results);
  } finally {
    servers.forEach(stop);
  }
}

await main();
