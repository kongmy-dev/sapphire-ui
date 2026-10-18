import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { engines, openPage } from "./measure.ts";

const root = import.meta.dirname;
const variants = ["tokens.src", "tokens.dflt-min", "tokens.node-min", "direct.dflt-min"];
const props = ["--card", "color-scheme", "background-color"];

for (const [name, engine] of Object.entries(engines)) {
  const browser = await engine.launch();
  for (const variant of variants) {
    const url = pathToFileURL(join(root, "pages", variant, "p1.html")).href;
    const { tab, close } = await openPage(browser, "light", url, `${name} ${variant}`);
    const rows = await tab.evaluate(
      (list) =>
        ["html", "body", "#c1"].map((sel) => {
          const style = getComputedStyle(document.querySelector(sel) as Element);
          return `${sel}: ${list.map((prop) => `${prop}=[${style.getPropertyValue(prop).trim()}]`).join(" ")}`;
        }),
      props,
    );
    console.log(`${name} ${variant} p1 emulated=light`);
    rows.forEach((row) => console.log(`  ${row}`));
    await close();
  }
  await browser.close();
}
