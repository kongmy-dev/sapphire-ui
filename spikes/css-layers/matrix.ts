export const variants = ["layered", "nolayer", "min", "control"] as const;
export const orders = ["A", "B", "C", "D"] as const;
export const staticOrders = ["S1", "S2"] as const;

export const fixtureFile: Record<(typeof variants)[number], string> = {
  layered: "sapphire.css",
  nolayer: "sapphire-nolayer-order.css",
  min: "sapphire.min.css",
  control: "sapphire-control-unlayered.css",
};

const combine = (suffixes: readonly string[]): string[] =>
  variants.flatMap((variant) => suffixes.map((suffix) => `${variant}-${suffix}`));

export const caseNames = combine(orders);
export const staticNames = combine(staticOrders);

export const page = (head: string) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>layers</title>
    ${head}
  </head>
  <body>
    <button class="sp-button" id="plain">plain</button>
    <button class="sp-button p-8 bg-red-500" id="utility">utility</button>
    <button class="sp-button app-override" id="unlayered">unlayered</button>
    <button class="p-8 bg-red-500" id="utility-ref">utility-ref</button>
  </body>
</html>
`;
