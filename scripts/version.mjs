import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
export const layer = read("src/index.ts").match(/export \* from "\.\/(layer-\d+)\.js"/)?.[1];
const schema = read("schemas/" + layer + ".typ");
export const number = Number(schema.match(/^#\[version\((\d+)\)\]/m)?.[1]);
if (layer !== "layer-" + number) throw Error("Invalid Layer schema version");

export function next(version, target, major = false) {
  const [x, y, z] = version.split(".").map(Number);
  if (!/^\d+\.\d+\.\d+$/.test(version) || target < y) throw Error("Invalid version or Layer downgrade");
  return [x + Number(major), target, major || target !== y ? 0 : z + 1].join(".");
}

const pkg = JSON.parse(read("package.json"));
export function checkVersion() {
  if (pkg.version.split(".")[1] !== String(number)) throw Error("Run npm run release for " + layer);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--major")) throw Error("Expected [--major]");
  const old = pkg.version;
  const version = next(old, number, args.includes("--major"));
  const lock = JSON.parse(read("package-lock.json"));
  if (lock.version !== old || lock.packages[""].version !== old) throw Error("Stale lockfile");
  pkg.version = lock.version = lock.packages[""].version = version;
  const docs = ["README.md", "README.ru.md", "HANDOFF.md"].map(path => [
    path, read(path).replaceAll(old, version).replace("· Layer " + old.split(".")[1] + " ·", "· Layer " + number + " ·")
  ]);
  for (const [path, data] of [["package.json", pkg], ["package-lock.json", lock]]) {
    writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
  }
  for (const [path, data] of docs) writeFileSync(path, data);
  console.log(version);
}
