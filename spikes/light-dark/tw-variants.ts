export type TwBuild = { cssMinify?: boolean; cssTarget?: string | string[] };
export type TwVariant = { name: string; tokens: string; mapping: "inline" | "plain"; build: TwBuild };

const baseline = ["chrome123", "firefox120", "safari17.5"];

export const twVariants: TwVariant[] = [
  { name: "inline-default", tokens: "tokens.css", mapping: "inline", build: {} },
  { name: "inline-nominify", tokens: "tokens.css", mapping: "inline", build: { cssMinify: false } },
  { name: "inline-esnext", tokens: "tokens.css", mapping: "inline", build: { cssTarget: "esnext" } },
  { name: "inline-baseline", tokens: "tokens.css", mapping: "inline", build: { cssTarget: baseline } },
  { name: "plain-default", tokens: "tokens.css", mapping: "plain", build: {} },
  { name: "plain-baseline", tokens: "tokens.css", mapping: "plain", build: { cssTarget: baseline } },
  { name: "rescope-default", tokens: "tokens.rescope.css", mapping: "inline", build: {} },
  { name: "scoped-default", tokens: "tokens.scoped.css", mapping: "inline", build: {} },
  { name: "control-baseline", tokens: "tokens.control.css", mapping: "inline", build: { cssTarget: baseline } },
];

const mappingBlock = (mapping: TwVariant["mapping"]) =>
  `@theme${mapping === "inline" ? " inline" : ""} {\n  --color-card: var(--card);\n  --color-background: var(--background);\n  --color-foreground: var(--foreground);\n}\n`;

export const appCss = (variant: TwVariant) =>
  `@import "tailwindcss";\n@import "../${variant.tokens}";\n\n${mappingBlock(variant.mapping)}`;
