import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cssVariants, pages, plainBody, twBody } from "./pages.ts";
import { builtPath, forms, noncolorFile, noncolorForms, variantName } from "./variants.ts";

const root = import.meta.dirname;
const layout = "body{margin:0;padding:16px;font:14px/1.4 system-ui,sans-serif}.card{margin-top:8px;padding:16px}";

const document = (head: string, body: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>light-dark</title>
${head}
</head>
${body}
</html>
`;

function write(path: string, text: string) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, text);
}

rmSync(join(root, "pages"), { recursive: true, force: true });
rmSync(join(root, "tw"), { recursive: true, force: true });

for (const variant of cssVariants) {
  for (const page of pages) {
    const head = `<link rel="stylesheet" href="../../${variant.css}">\n<style>${layout}</style>`;
    write(join(root, "pages", variant.name, `${page.name}.html`), document(head, plainBody(page.root)));
  }
}

const probes = `<body>
<div data-theme="light"><div class="probe" id="pl">light</div></div>
<div data-theme="dark"><div class="probe" id="pd">dark</div></div>
<div><div class="probe" id="ps">system</div></div>
</body>`;

for (const form of forms.filter((f) => noncolorForms.includes(f.name))) {
  const name = variantName(noncolorFile, form);
  write(join(root, "pages", name, "noncolor.html"), document(`<link rel="stylesheet" href="../../${builtPath(noncolorFile, form)}">`, probes));
}

write(join(root, "tw", "main.js"), `import "./app.css";\n`);

for (const page of pages) {
  const head = `<script type="module" src="./main.js"></script>`;
  write(join(root, "tw", `${page.name}.html`), document(head, twBody(page.root)));
}
