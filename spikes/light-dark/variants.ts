export type TokenFile = { stem: string; file: string };
export type Form = { name: string; flags: string[] | null };

export const tokenFiles: TokenFile[] = [
  { stem: "tokens", file: "tokens.css" },
  { stem: "rescope", file: "tokens.rescope.css" },
  { stem: "direct", file: "tokens.direct.css" },
  { stem: "scoped", file: "tokens.scoped.css" },
  { stem: "control", file: "tokens.control.css" },
];

export const noncolorFile: TokenFile = { stem: "noncolor", file: "noncolor.css" };

export const forms: Form[] = [
  { name: "src", flags: null },
  { name: "dflt", flags: [] },
  { name: "dflt-min", flags: ["--minify"] },
  { name: "browser-min", flags: ["--target=browser", "--minify"] },
  { name: "bun-min", flags: ["--target=bun", "--minify"] },
  { name: "node-min", flags: ["--target=node", "--minify"] },
  { name: "bun", flags: ["--target=bun"] },
  { name: "node", flags: ["--target=node"] },
];

export const noncolorForms = ["src", "dflt-min", "node-min"];

export const variantName = (token: TokenFile, form: Form) => `${token.stem}.${form.name}`;
export const builtPath = (token: TokenFile, form: Form) =>
  form.flags === null ? token.file : `built/${token.stem}.${form.name}.css`;
