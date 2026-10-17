import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fixtureFile, orders, page, variants } from "./matrix.ts";

type Order = (typeof orders)[number];

const override = ".app-override {\n  background-color: rgb(255, 0, 0);\n}\n";
const tailwindOnly = `@import "tailwindcss";\n\n${override}`;

const appCss: Record<Order, string> = {
  A: `@import "tailwindcss";\n@import "./sapphire.css";\n\n${override}`,
  B: `@import "./sapphire.css";\n@import "tailwindcss";\n\n${override}`,
  C: tailwindOnly,
  D: tailwindOnly,
};

const mainJs: Record<Order, string> = {
  A: `import "./app.css";\n`,
  B: `import "./app.css";\n`,
  C: `import "./sapphire.css";\nimport "./app.css";\n`,
  D: `import "./app.css";\nimport "./sapphire.css";\n`,
};

const script = `<script type="module" src="./main.js"></script>`;
const root = join(import.meta.dirname, "cases");
rmSync(root, { recursive: true, force: true });

function write(dir: string, css: string, js: string, sapphire?: string) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "app.css"), css);
  writeFileSync(join(dir, "main.js"), js);
  writeFileSync(join(dir, "index.html"), page(script));
  if (sapphire) copyFileSync(join(import.meta.dirname, "fixtures", sapphire), join(dir, "sapphire.css"));
}

for (const variant of variants) {
  for (const order of orders) {
    write(join(root, `${variant}-${order}`), appCss[order], mainJs[order], fixtureFile[variant]);
  }
}

write(join(root, "tailwind-only"), tailwindOnly, `import "./app.css";\n`);
