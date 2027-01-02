import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/main.ts"],
  platform: "node",
  target: "node24",
  sourcemap: true,
  deps: { alwaysBundle: [/^@would-you\//] },
});
