import { checkVersion } from "./version.mjs";
checkVersion();
import { execFileSync } from "node:child_process";
import { cpSync, rmSync, readdirSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
rmSync(".build/src", { recursive: true, force: true });
cpSync("src", ".build/src", { recursive: true });
cpSync("wasm", "dist", { recursive: true });
for (const name of readdirSync("wasm").filter(f => f.endsWith(".d.ts"))) {
  cpSync("wasm/" + name, ".build/src/" + name);
}
execFileSync(process.execPath, [
  "node_modules/typescript/bin/tsc", "--strict", "--target", "es2022",
  "--module", "es2022", "--moduleResolution", "bundler", "--lib", "esnext,dom",
  "--declaration", "--outDir", "dist", ".build/src/index.ts",
], { stdio: "inherit" });
