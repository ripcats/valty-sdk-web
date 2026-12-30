import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
mkdirSync(".build/gen", { recursive: true });
import { layer } from "./version.mjs";
execFileSync("typikon", [
  "generate",
  "backend",
  "schemas/" + layer + ".typ",
  "--target",
  "typescript",
  "--out-dir",
  ".build/gen",
]);
const source = readFileSync(".build/gen/" + layer + ".ts", "utf8");
const start = source.search(/^export (interface|enum|type) /m);
const end = source.search(/^export function /m);
if (start < 0 || end <= start) throw Error("Unsupported Typikon TS backend");
const fns = [
  ...source.matchAll(
    /\{ name: "([\w.]+)", request: "(\w+)", result: "(\w+)",/g,
  ),
];
if (!fns.length || new Set(fns.map((f) => f[1])).size !== fns.length)
  throw Error("Invalid RPC catalog");
const fingerprint = createHash("sha256")
  .update(readFileSync("schemas/" + layer + ".typ"))
  .digest("hex");
const header =
  "// Generated from " +
  layer +
  ".typ by scripts/generate.mjs\n// SHA256 " +
  fingerprint +
  "\n";
const type = (t) => (t === "Empty" ? "undefined" : "L." + t);
const map = (name, index) =>
  "export type " +
  name +
  " = {\n" +
  fns.map((f) => '  "' + f[1] + '": ' + type(f[index]) + ";").join("\n") +
  "\n};\n";
const methods =
  header +
  'import type * as L from "./' +
  layer +
  '.js";\n' +
  map("Requests", 2) +
  map("Responses", 3) +
  "export const methods = [\n" +
  fns.map((f) => '  "' + f[1] + '",').join("\n") +
  "\n] as const;\n";
writeFileSync(
  "src/" + layer + ".ts",
  header + source.slice(start, end).trim() + "\n",
);
writeFileSync("src/methods.ts", methods);
