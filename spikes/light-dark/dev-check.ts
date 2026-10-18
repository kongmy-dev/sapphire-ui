import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { engines, judge, openPage, readColors } from "./measure.ts";
import { pages, twProbes } from "./pages.ts";
import { appCss, twVariants } from "./tw-variants.ts";

const root = import.meta.dirname;
const origin = "http://localhost:4298";
const variant = twVariants[0];
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

writeFileSync(join(root, "tw", "app.css"), appCss(variant));
const server = spawn("bunx", ["vite", "--port", "4298", "--strictPort"], { cwd: root, stdio: "ignore", detached: true });
try {
  for (let attempt = 0; attempt < 100 && !(await fetch(`${origin}/p1.html`).then((r) => r.ok, () => false)); attempt++) await sleep(300);
  const css = await fetch(`${origin}/app.css?direct`).then((r) => r.text());
  const count = (needle: string) => css.split(needle).length - 1;
  console.log(`$ bunx vite --port 4298   (dev server, tokens=${variant.tokens} mapping=${variant.mapping})`);
  console.log(`GET /app.css?direct : ${css.length} bytes, light-dark( x${count("light-dark(")}, --lightningcss x${count("--lightningcss")}`);
  for (const [name, engine] of Object.entries(engines)) {
    const browser = await engine.launch();
    for (const emu of ["light", "dark"] as const) {
      const row: string[] = [];
      for (const page of pages) {
        const { tab, close } = await openPage(browser, emu, `${origin}/${page.name}.html`, `${name} dev ${page.name}`);
        const probes = twProbes(page.root, emu);
        const got = await readColors(tab, probes.map((probe) => probe.sel));
        row.push(judge(probes, got).length === 0 ? "P" : "F");
        await close();
      }
      console.log(`dev ${variant.name} emulated=${emu} ${name} ${row.join("")}   (pages ${pages.map((p) => p.name).join(" ")})`);
    }
    await browser.close();
  }
} finally {
  if (server.pid) process.kill(-server.pid, "SIGTERM");
}
