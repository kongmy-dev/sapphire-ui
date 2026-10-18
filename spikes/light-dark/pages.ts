import { builtPath, forms, tokenFiles, variantName } from "./variants.ts";

export type Scheme = "light" | "dark";
export type Scope = { theme?: Scheme; dark?: boolean; kids?: Scope[] };
export type Probe = { sel: string; bg: "background" | "card"; fg: boolean; scheme: Scheme };

export const pages: { name: string; root: Scope }[] = [
  { name: "p1", root: { theme: "light", kids: [{ theme: "dark" }] } },
  { name: "p2", root: { theme: "dark", kids: [{ theme: "light" }] } },
  { name: "p3", root: { theme: "light", kids: [{ theme: "dark", kids: [{ theme: "light" }] }] } },
  { name: "p4", root: { kids: [{}] } },
  { name: "p5a", root: { theme: "light", kids: [{ dark: true }] } },
  { name: "p5b", root: { dark: true, kids: [{ theme: "light" }] } },
  { name: "p5c", root: { kids: [{ dark: true }] } },
];

export const cssVariants = tokenFiles.flatMap((token) =>
  forms.map((form) => ({ name: variantName(token, form), css: builtPath(token, form) })),
);

export const expectedBg: Record<Probe["bg"], Record<Scheme, string>> = {
  background: { light: "rgb(255, 255, 255)", dark: "rgb(11, 21, 48)" },
  card: { light: "rgb(248, 246, 241)", dark: "rgb(20, 33, 61)" },
};
export const expectedFg: Record<Scheme, string> = {
  light: "rgb(11, 21, 48)",
  dark: "rgb(245, 241, 232)",
};

const schemeOf = (scope: Scope, inherited: Scheme): Scheme =>
  scope.theme ?? (scope.dark ? "dark" : inherited);

const themeAttr = (scope: Scope) => (scope.theme ? ` data-theme="${scope.theme}"` : "");
const classAttr = (scope: Scope, base = "") => {
  const names = [base, scope.dark ? "dark" : ""].filter(Boolean).join(" ");
  return names ? ` class="${names}"` : "";
};

function walk(scope: Scope, inherited: Scheme, visit: (scope: Scope, scheme: Scheme) => void) {
  const scheme = schemeOf(scope, inherited);
  visit(scope, scheme);
  (scope.kids ?? []).forEach((kid) => walk(kid, scheme, visit));
}

export function plainProbes(root: Scope, emulated: Scheme): Probe[] {
  const found: Probe[] = [];
  walk(root, emulated, (_, scheme) => {
    const sel = found.length === 0 ? "body" : `#c${found.length}`;
    found.push({ sel, bg: found.length === 0 ? "background" : "card", fg: true, scheme });
  });
  return found;
}

export function twProbes(root: Scope, emulated: Scheme): Probe[] {
  const found: Probe[] = [{ sel: "body", bg: "background", fg: true, scheme: schemeOf(root, emulated) }];
  let index = 0;
  walk(root, emulated, (_, scheme) => {
    found.push({ sel: `#bg${index}`, bg: "background", fg: false, scheme });
    found.push({ sel: `#c${index}`, bg: "card", fg: false, scheme });
    index++;
  });
  return found;
}

function plainCard(scope: Scope, next: () => number): string {
  const id = next();
  const kids = (scope.kids ?? []).map((kid) => plainCard(kid, next)).join("");
  return `<div id="c${id}"${classAttr(scope, "card")}${themeAttr(scope)}>c${id}${kids}</div>`;
}

export function plainBody(root: Scope): string {
  let count = 0;
  const next = () => ++count;
  const kids = (root.kids ?? []).map((kid) => plainCard(kid, next)).join("");
  return `<body${themeAttr(root)}${classAttr(root)}>body${kids}</body>`;
}

function twScope(scope: Scope, next: () => number): string {
  const id = next();
  const kids = (scope.kids ?? []).map((kid) => twScope(kid, next)).join("");
  return `<div id="s${id}"${themeAttr(scope)}${classAttr(scope)}>${twLeaves(id)}${kids}</div>`;
}

const twLeaves = (id: number) =>
  `<div id="bg${id}" class="bg-background h-6">bg${id}</div><div id="c${id}" class="bg-card h-6">c${id}</div>`;

export function twBody(root: Scope): string {
  let count = 0;
  const next = () => ++count;
  const kids = (root.kids ?? []).map((kid) => twScope(kid, next)).join("");
  return `<body${themeAttr(root)}${classAttr(root)}>${twLeaves(0)}${kids}</body>`;
}
