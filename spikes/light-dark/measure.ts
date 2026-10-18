import { type Browser, type BrowserType, chromium, firefox, type Page, webkit } from "@playwright/test";
import { expectedBg, expectedFg, type Probe, type Scheme } from "./pages.ts";

export const engines: Record<string, BrowserType> = { chromium, firefox, webkit };
export const emulations: Scheme[] = ["light", "dark"];
export const viewport = { width: 360, height: 280 };

export type Colors = Record<string, { bg: string; fg: string }>;
export type Cell = { bad: string[]; got: Colors };
export type Job = { variant: string; page: string; emu: Scheme };

export const keyOf = (job: Job, engine: string) => `${job.variant}|${job.page}|${job.emu}|${engine}`;
const pad = (text: string, width: number) => text.padEnd(width);

export async function openPage(browser: Browser, emu: Scheme, url: string, label: string) {
  for (let attempt = 1; ; attempt++) {
    const context = await browser.newContext({ colorScheme: emu, viewport });
    const tab = await context.newPage();
    const loaded = await tab.goto(url, { timeout: 15000 }).then(() => true, () => false);
    if (loaded) return { tab, close: () => context.close() };
    await context.close();
    if (attempt === 3) throw new Error(`navigation failed 3 times: ${label}`);
    console.log(`navigation retry ${attempt}: ${label}`);
  }
}

export const readColors = (tab: Page, sels: string[]): Promise<Colors> =>
  tab.evaluate(
    (list) =>
      Object.fromEntries(
        list.map((sel) => {
          const style = getComputedStyle(document.querySelector(sel) as Element);
          return [sel, { bg: style.backgroundColor, fg: style.color }];
        }),
      ),
    sels,
  );

export function judge(probes: Probe[], got: Colors): string[] {
  return probes.flatMap((probe) => {
    const bad: string[] = [];
    const want = expectedBg[probe.bg][probe.scheme];
    if (got[probe.sel].bg !== want) bad.push(`${probe.sel} bg=${got[probe.sel].bg} want ${want} (${probe.scheme})`);
    if (probe.fg && got[probe.sel].fg !== expectedFg[probe.scheme])
      bad.push(`${probe.sel} fg=${got[probe.sel].fg} want ${expectedFg[probe.scheme]} (${probe.scheme})`);
    return bad;
  });
}

const names = Object.keys(engines);
const pageOrder = (jobs: Job[]) => [...new Set(jobs.map((job) => job.page))];
const rowsOf = (jobs: Job[]) => {
  const seen = new Set<string>();
  return jobs.filter((job) => !seen.has(`${job.variant}|${job.emu}`) && seen.add(`${job.variant}|${job.emu}`));
};
const cellOf = (jobs: Job[], results: Map<string, Cell>, row: Job, engine: string) =>
  pageOrder(jobs)
    .map((page) => (results.get(keyOf({ variant: row.variant, page, emu: row.emu }, engine))?.bad.length === 0 ? "P" : "F"))
    .join("");

export function printMatrix(title: string, jobs: Job[], results: Map<string, Cell>) {
  console.log(`\n${title}`);
  console.log(`each cell = one letter per page in this order: ${pageOrder(jobs).join(" ")}   (P = every probe matched, F = at least one probe differed)`);
  console.log(pad("variant", 22) + pad("emulated", 10) + names.map((e) => pad(e, 10)).join("") + "engines agree");
  for (const row of rowsOf(jobs)) {
    const cells = names.map((e) => cellOf(jobs, results, row, e));
    const agree = new Set(cells).size === 1 ? "yes" : "NO";
    console.log(pad(row.variant, 22) + pad(row.emu, 10) + cells.map((c) => pad(c, 10)).join("") + agree);
  }
}

export function printSummary(jobs: Job[], results: Map<string, Cell>) {
  console.log("\nPASS COUNT PER VARIANT (cells = pages x emulations x engines)");
  for (const variant of [...new Set(jobs.map((j) => j.variant))]) {
    const cells = jobs.filter((j) => j.variant === variant).flatMap((j) => names.map((e) => results.get(keyOf(j, e))));
    console.log(`${pad(variant, 22)}${cells.filter((c) => c?.bad.length === 0).length}/${cells.length}`);
  }
}

export function printDetails(jobs: Job[], results: Map<string, Cell>) {
  console.log("\nMEASURED VALUES FOR FAILING CELLS (per variant and emulation: first failing page, first failing engine; all its bad probes)");
  for (const row of rowsOf(jobs)) {
    const failingPage = pageOrder(jobs).find((page) =>
      names.some((e) => (results.get(keyOf({ variant: row.variant, page, emu: row.emu }, e))?.bad.length ?? 0) > 0),
    );
    if (!failingPage) continue;
    const job = { variant: row.variant, page: failingPage, emu: row.emu };
    const engine = names.find((e) => (results.get(keyOf(job, e))?.bad.length ?? 0) > 0) as string;
    const failedEngines = names.filter((e) => (results.get(keyOf(job, e))?.bad.length ?? 0) > 0);
    console.log(`${row.variant} emulated=${row.emu} ${failingPage} [${failedEngines.join(",")}] ${(results.get(keyOf(job, engine)) as Cell).bad.join(" ; ")}`);
  }
}
