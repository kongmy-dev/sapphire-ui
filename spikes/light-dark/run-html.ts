import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Cell, emulations, engines, type Job, judge, keyOf, openPage, printDetails, printMatrix, printSummary, readColors } from "./measure.ts";
import { cssVariants, type Probe, type Scheme } from "./pages.ts";

const root = import.meta.dirname;
const layout = "body{margin:0;padding:16px;font:14px/1.4 system-ui,sans-serif}.card{margin-top:8px;padding:16px}";
const keep = [
  "tokens.src",
  "tokens.dflt-min",
  "tokens.node-min",
  "rescope.src",
  "rescope.dflt-min",
  "rescope.node-min",
  "direct.dflt-min",
  "scoped.dflt-min",
  "control.src",
  "control.dflt-min",
];
const variants = cssVariants.filter((variant) => keep.includes(variant.name));

type HtmlPage = { name: string; htmlTheme: Scheme; cardTheme?: Scheme };
const htmlPages: HtmlPage[] = [
  { name: "h1", htmlTheme: "dark" },
  { name: "h2", htmlTheme: "light" },
  { name: "h3", htmlTheme: "dark", cardTheme: "light" },
  { name: "h4", htmlTheme: "light", cardTheme: "dark" },
];

const probesOf = (page: HtmlPage): Probe[] => [
  { sel: "body", bg: "background", fg: true, scheme: page.htmlTheme },
  { sel: "#c1", bg: "card", fg: true, scheme: page.cardTheme ?? page.htmlTheme },
];

const markup = (page: HtmlPage, css: string) => `<!doctype html>
<html lang="en" data-theme="${page.htmlTheme}">
<head>
<meta charset="utf-8">
<title>html scope</title>
<link rel="stylesheet" href="../../${css}">
<style>${layout}</style>
</head>
<body>body<div id="c1" class="card"${page.cardTheme ? ` data-theme="${page.cardTheme}"` : ""}>c1</div></body>
</html>
`;

rmSync(join(root, "pages-html"), { recursive: true, force: true });
for (const variant of variants) {
  mkdirSync(join(root, "pages-html", variant.name), { recursive: true });
  for (const page of htmlPages) writeFileSync(join(root, "pages-html", variant.name, `${page.name}.html`), markup(page, variant.css));
}

const jobs: Job[] = emulations.flatMap((emu) =>
  variants.flatMap((variant) => htmlPages.map((page) => ({ variant: variant.name, page: page.name, emu }))),
);
const results = new Map<string, Cell>();
const versions: string[] = [];
for (const engineName of Object.keys(engines)) {
  const browser = await engines[engineName].launch();
  for (const job of jobs) {
    const url = pathToFileURL(join(root, "pages-html", job.variant, `${job.page}.html`)).href;
    const { tab, close } = await openPage(browser, job.emu, url, `${engineName} ${job.variant} ${job.page}`);
    const probes = probesOf(htmlPages.find((page) => page.name === job.page) as HtmlPage);
    const got = await readColors(tab, probes.map((probe) => probe.sel));
    await close();
    results.set(keyOf(job, engineName), { bad: judge(probes, got), got });
  }
  versions.push(`${engineName} ${browser.version()}`);
  await browser.close();
}

console.log(`engines: ${versions.join(" | ")}`);
console.log("pages: h1 = html[data-theme=dark], body and card unscoped | h2 = html light | h3 = html dark + card data-theme=light | h4 = html light + card data-theme=dark");
printMatrix("DATA-THEME ON <html> (computed background-color and color of body and the card)", jobs, results);
printSummary(jobs, results);
printDetails(jobs, results);
