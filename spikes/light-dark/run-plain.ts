import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "@playwright/test";
import {
  type Cell,
  emulations,
  engines,
  type Job,
  judge,
  keyOf,
  openPage,
  printDetails,
  printMatrix,
  printSummary,
  readColors,
} from "./measure.ts";
import { cssVariants, pages, plainProbes, type Scheme } from "./pages.ts";
import { noncolorFile, noncolorForms, variantName } from "./variants.ts";

const root = import.meta.dirname;
const shotVariants = ["tokens.src", "tokens.dflt-min", "tokens.node-min", "rescope.dflt-min", "control.src"];
const tableVariants = ["tokens.dflt-min", "rescope.dflt-min"];
const shotPages = ["p1", "p2", "p3"];
const noncolorProps = ["borderTopColor", "borderTopLeftRadius", "paddingTop", "fontWeight", "boxShadow", "backgroundImage"];
const noncolorPages = noncolorForms.map((form) => variantName(noncolorFile, { name: form, flags: [] }));

const jobs: Job[] = emulations.flatMap((emu) =>
  cssVariants.flatMap((variant) => pages.map((page) => ({ variant: variant.name, page: page.name, emu }))),
);

const pageRoots = new Map(pages.map((page) => [page.name, page.root]));
const probesFor = (job: Job) => plainProbes(pageRoots.get(job.page)!, job.emu);
const wantsShot = (job: Job) => shotVariants.includes(job.variant) && shotPages.includes(job.page);
const urlOf = (...parts: string[]) => pathToFileURL(join(root, ...parts)).href;
const labelOf = (job: Job, engine: string) => `${engine} ${job.emu} ${job.variant} ${job.page}`;

async function measureCell(browser: Browser, job: Job, engine: string): Promise<Cell> {
  const { tab, close } = await openPage(
    browser,
    job.emu,
    urlOf("pages", job.variant, `${job.page}.html`),
    labelOf(job, engine),
  );
  const probes = probesFor(job);
  const got = await readColors(tab, probes.map((probe) => probe.sel));
  if (wantsShot(job)) await tab.screenshot({ path: join(root, "shots", `${job.variant}-${job.page}-${job.emu}-${engine}.png`) });
  await close();
  return { bad: judge(probes, got), got };
}

const readNoncolor = (tab: Page): Promise<Record<string, string>> =>
  tab.evaluate(
    (props) =>
      Object.fromEntries(
        ["#pl", "#pd", "#ps"].map((sel) => {
          const style = getComputedStyle(document.querySelector(sel) as Element) as unknown as Record<string, string>;
          return [sel, props.map((prop) => `${prop}=${style[prop]}`).join(" | ")];
        }),
      ),
    noncolorProps,
  );

type NoncolorRow = { form: string; emu: Scheme; sel: string };
const noncolorRows = new Map<string, { row: NoncolorRow; byEngine: Record<string, string> }>();

async function measureNoncolor(engineName: string) {
  const browser = await engines[engineName].launch();
  for (const emu of emulations) {
    for (const name of noncolorPages) {
      const { tab, close } = await openPage(browser, emu, urlOf("pages", name, "noncolor.html"), `${engineName} ${name}`);
      for (const [sel, text] of Object.entries(await readNoncolor(tab))) {
        const key = `${name}|${emu}|${sel}`;
        const entry = noncolorRows.get(key) ?? { row: { form: name, emu, sel }, byEngine: {} };
        entry.byEngine[engineName] = text;
        noncolorRows.set(key, entry);
      }
      await close();
    }
  }
  await browser.close();
}

async function measureEngine(engineName: string, results: Map<string, Cell>): Promise<string> {
  const browser = await engines[engineName].launch();
  for (const job of jobs) results.set(keyOf(job, engineName), await measureCell(browser, job, engineName));
  const version = `${engineName} ${browser.version()}`;
  await browser.close();
  return version;
}

mkdirSync(join(root, "shots"), { recursive: true });
const results = new Map<string, Cell>();
const versions: string[] = [];
for (const engineName of Object.keys(engines)) versions.push(await measureEngine(engineName, results));

console.log(`engines: ${versions.join(" | ")}`);
printMatrix("PLAIN PAGES MATRIX (computed background-color and color of body and each card)", jobs, results);
printSummary(jobs, results);
printDetails(jobs, results);

console.log("\nEVERY PROBE, chromium (computed background-color / color; want = scheme the element should have)");
for (const variant of tableVariants) {
  for (const emu of emulations) {
    for (const page of pages) {
      const job = { variant, page: page.name, emu };
      const got = results.get(keyOf(job, "chromium")) as Cell;
      const cells = probesFor(job).map((probe) => `${probe.sel} ${got.got[probe.sel].bg} / ${got.got[probe.sel].fg} (want ${probe.scheme})`);
      console.log(`${variant} emulated=${emu} ${page.name}: ${cells.join(" | ")}`);
    }
  }
}

console.log("\nNON-COLOUR TOKENS (light-dark() takes <color> only; values below are computed styles. #pl = data-theme light, #pd = data-theme dark, #ps = no data-theme)");
for (const engineName of Object.keys(engines)) await measureNoncolor(engineName);
for (const { row, byEngine } of noncolorRows.values()) {
  const values = Object.values(byEngine);
  const same = new Set(values).size === 1;
  console.log(`${row.form} emulated=${row.emu} ${row.sel} engines-agree=${same ? "yes" : "NO"}`);
  if (same) console.log(`  all: ${values[0]}`);
  else for (const [engineName, text] of Object.entries(byEngine)) console.log(`  ${engineName}: ${text}`);
}
