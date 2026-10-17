import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const name = process.env.CASE;
const cases = resolve(import.meta.dirname, "cases");
const dist = resolve(import.meta.dirname, "dist");

export default defineConfig(({ command }) => ({
  plugins: [tailwindcss()],
  base: command === "build" ? "./" : "/",
  root: name ? resolve(cases, name) : cases,
  build: { outDir: name ? resolve(dist, name) : dist, emptyOutDir: true },
}));
