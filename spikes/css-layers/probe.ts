import { readFileSync } from "node:fs";
import { transform } from "lightningcss";

const layerTokens = /@layer [a-z, ]+[;{]/g;
const code = readFileSync(process.argv[2]);

for (const minify of [false, true]) {
  const out = transform({
    filename: "in.css",
    code,
    minify,
    targets: { chrome: 111 << 16 },
  }).code.toString();
  console.log(`minify=${minify}: ${(out.match(layerTokens) ?? []).join(" ")}`);
}
