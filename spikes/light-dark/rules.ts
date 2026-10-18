import { readFileSync } from "node:fs";

const depthDelta = (char: string) => ({ "{": 1, "}": -1 })[char] ?? 0;

export function topLevelRules(css: string): string[] {
  const rules: string[] = [];
  let depth = 0;
  let start = 0;
  [...css].forEach((char, index) => {
    depth += depthDelta(char);
    if (char !== "}" || depth !== 0) return;
    rules.push(css.slice(start, index + 1).trim());
    start = index + 1;
  });
  return rules;
}

export const matchingRules = (file: string, pattern: RegExp): string[] =>
  topLevelRules(readFileSync(file, "utf8")).filter((rule) => pattern.test(rule));

if (import.meta.main) {
  const fallback = "light-dark|lightningcss|buncss|data-theme|\\.dark|bg-card|bg-background|color-scheme";
  const [file, source = fallback] = process.argv.slice(2);
  matchingRules(file, new RegExp(source)).forEach((rule) => console.log(rule));
}
