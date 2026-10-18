import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { pages } from "./pages.ts";

const here = import.meta.dirname;
const out = process.env.TW_OUT;
const build = JSON.parse(process.env.TW_BUILD ?? "{}");

export default defineConfig({
  root: resolve(here, "tw"),
  base: "./",
  plugins: [tailwindcss()],
  build: {
    outDir: out ? resolve(here, "dist-tw", out) : resolve(here, "dist-tw"),
    emptyOutDir: true,
    ...build,
    rolldownOptions: {
      input: pages.map((page) => resolve(here, "tw", `${page.name}.html`)),
    },
  },
});
