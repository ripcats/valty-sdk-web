// Scan the unpacked package, including byte strings embedded in both WASM modules.
// Never print matching data: a rejected file may contain a credential.
import { readFileSync, readdirSync, existsSync, lstatSync } from "node:fs";
import { join, basename } from "node:path";

const root = process.argv[2] || ".";
const standalone = existsSync(join(root, "valty_protocol_wasm_bg.wasm"));
const compiled = standalone ? root : join(root, "dist");
const publicKey = "58cfdfe5b670ca00b2d228ed8d269467ce4b8819c07b6109d9418bb995cc7f92";
const rules = [
  ["local build path", /(?:\/(?:home|Users|root|tmp|private\/tmp|var\/lib|workspace|github\/workspace)\/|[a-z]:[\\/]Users[\\/])/i],
  ["private credential", /-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:redis|postgres(?:ql)?):\/\/[^\s]+@|npm_[A-Za-z0-9]{32,}|gh[pousr]_[A-Za-z0-9]{32,}/],
  ["embedded credentials", /(?:sealed_session|app_hash)\s*["']?\s*[:=]\s*(?:["'][\w-]{40,}|\[\s*\d+\s*,)/],
  ["literal account ID", /(?:user_id["']?\s*[:=]|user\.get\s*\()\s*["']?\d{4,}/],
  ["private document", /(?:HANDOFF[^/]*\.md|\.(?:env|secret)|\.pem|\.key)$/i],
];
function scan(file) {
  const stat = lstatSync(file);
  if (stat.isSymbolicLink()) throw Error("Unexpected link in public files");
  if (stat.isDirectory()) {
    for (const entry of readdirSync(file)) scan(join(file, entry));
    return;
  }
  const bytes = readFileSync(file);
  const text = bytes.toString("utf8");
  for (const [label, pattern] of rules) {
    if (pattern.test(basename(file)) || pattern.test(text))
      throw Error("Public release rejected: " + label + " in " + basename(file));
  }
  if (file.endsWith(".wasm") && !WebAssembly.validate(bytes))
    throw Error("Invalid WASM");
  if (file.endsWith(".md") && /(?:reserved|зарезервирован).{0,30}\d{3}|\d{3}.{0,30}(?:reserved|зарезервирован)|(?:service accounts?|сервисн\S* аккаунт\S*).{0,70}(?:SMS|QR)/iu.test(text))
    throw Error("Remove deployment policy from " + basename(file));
  if (file.endsWith(".md") && /(?:^|[^\d])\d{6,15}(?!\d)/.test(
    text.replaceAll(publicKey, "").replaceAll("12025550142", "")))
    throw Error("Use a variable or a fictional example in " + basename(file));
}

if (process.argv[2]) {
  scan(root);
  for (const name of readdirSync(root)) {
    if (!standalone && !["package.json", "README.md", "README.ru.md", "dist"].includes(name))
      throw Error("Unexpected package entry");
  }
} else {
  for (const name of ["dist", "README.md", "README.ru.md", "package.json", "src",
    "test/types.ts", "test/unit.test.mjs", "test/wasm.test.mjs", "wasm", "schemas"])
    if (existsSync(name)) scan(name);
}
for (const name of standalone ? ["README.md"] : ["README.md", "README.ru.md"])
  if (!readFileSync(join(root, name), "utf8").includes(publicKey))
    throw Error("Missing documented public DC1 verification key");
const wasm = readFileSync(join(compiled, "valty_protocol_wasm_bg.wasm"));
if (!wasm.includes(Buffer.from(publicKey, "hex")))
  throw Error("DC1 verification key mismatch");
console.log("Public files and DC1 verification key OK");
