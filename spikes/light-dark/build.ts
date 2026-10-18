import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { $ } from "bun";
import { builtPath, forms, noncolorFile, tokenFiles } from "./variants.ts";

const root = import.meta.dirname;
const count = (text: string, needle: string) => text.split(needle).length - 1;

rmSync(join(root, "built"), { recursive: true, force: true });
mkdirSync(join(root, "built"));

console.log(`bun ${Bun.version}`);
console.log("variant              command                                                            bytes  light-dark(  --buncss");
for (const token of [...tokenFiles, noncolorFile]) {
  for (const form of forms) {
    const out = builtPath(token, form);
    const command =
      form.flags === null ? `(source, no build) ${token.file}` : `bun build ${token.file} ${form.flags.join(" ")} --outfile=${out}`;
    if (form.flags !== null) await $`bun build ${token.file} ${form.flags} --outfile=${join(root, out)}`.cwd(root).quiet();
    const text = readFileSync(join(root, out), "utf8");
    const label = `${token.stem}.${form.name}`;
    console.log(
      `${label.padEnd(21)}${command.padEnd(67)}${String(statSync(join(root, out)).size).padStart(5)}${String(count(text, "light-dark(")).padStart(13)}${String(count(text, "--buncss")).padStart(10)}`,
    );
  }
}

console.log("\nBYTE-IDENTITY CHECKS (bun build output compared on stdout, no --outfile)");
const emit = async (file: string, flags: string[]) => (await $`bun build ${file} ${flags}`.cwd(root).quiet()).text();
for (const token of [...tokenFiles, noncolorFile]) {
  const pairs: [string[], string[]][] = [
    [[], ["--target=browser"]],
    [["--minify"], ["--target=browser", "--minify"]],
    [["--target=bun"], ["--target=node"]],
    [["--target=bun", "--minify"], ["--target=node", "--minify"]],
  ];
  for (const [a, b] of pairs) {
    const same = (await emit(token.file, a)) === (await emit(token.file, b));
    console.log(`${token.file.padEnd(20)} [${a.join(" ") || "(none)"}] vs [${b.join(" ")}] identical=${same}`);
  }
}
