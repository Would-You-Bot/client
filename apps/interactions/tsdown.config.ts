import { cpSync } from "node:fs";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/main.ts", "src/register.ts"],
  platform: "node",
  target: "node24",
  sourcemap: true,
  deps: { alwaysBundle: [/^(?!@napi-rs\/)/], neverBundle: [/^@napi-rs\//] },
  onSuccess: () => {
    cpSync("../../packages/content/data/fonts", "dist/data/fonts", { recursive: true });
    cpSync("../../packages/database/migrations", "dist/migrations", { recursive: true });
  },
});
