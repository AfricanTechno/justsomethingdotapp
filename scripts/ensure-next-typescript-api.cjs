/**
 * TypeScript 7 ships a native tsc and no longer provides lib/typescript.js.
 * Next.js 14 still requires that classic JS API for build setup.
 *
 * Keep TS 7 as the project compiler (`tsc`), and bridge in the classic API from
 * typescript-js-api (npm alias to typescript@5) so Next can require it.
 *
 * TS 7 also sets package.json "type": "module", which would make the bridged
 * .js files load as ESM and break Next's require(). Strip that for the
 * installed package only.
 */
const fs = require("node:fs");
const path = require("node:path");

function packageRoot(name) {
  return path.dirname(require.resolve(`${name}/package.json`));
}

const tsRoot = packageRoot("typescript");
const targetApi = path.join(tsRoot, "lib", "typescript.js");
const pkgPath = path.join(tsRoot, "package.json");

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
let pkgChanged = false;

if (pkg.type === "module") {
  delete pkg.type;
  pkgChanged = true;
}

if (!pkg.exports || typeof pkg.exports !== "object") {
  pkg.exports = { ".": "./lib/typescript.js" };
  pkgChanged = true;
}
if (!pkg.exports["./lib/typescript.js"]) {
  pkg.exports["./lib/typescript.js"] = "./lib/typescript.js";
  pkgChanged = true;
}
if (!pkg.exports["./lib/*"]) {
  pkg.exports["./lib/*"] = "./lib/*";
  pkgChanged = true;
}
if (!pkg.main) {
  pkg.main = "./lib/typescript.js";
  pkgChanged = true;
}

if (pkgChanged) {
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 4)}\n`);
}

if (fs.existsSync(targetApi)) {
  process.exit(0);
}

let classicRoot;
try {
  classicRoot = packageRoot("typescript-js-api");
} catch {
  console.warn(
    "[ensure-next-typescript-api] typescript-js-api not installed; Next.js may fail to detect TypeScript.",
  );
  process.exit(0);
}

const classicLib = path.join(classicRoot, "lib");
const targetLib = path.join(tsRoot, "lib");
fs.mkdirSync(targetLib, { recursive: true });

for (const entry of fs.readdirSync(classicLib, { withFileTypes: true })) {
  const dest = path.join(targetLib, entry.name);
  if (fs.existsSync(dest)) continue;
  fs.cpSync(path.join(classicLib, entry.name), dest, { recursive: true });
}

if (!fs.existsSync(targetApi)) {
  console.error(
    "[ensure-next-typescript-api] Failed to create typescript/lib/typescript.js",
  );
  process.exit(1);
}

console.log(
  "[ensure-next-typescript-api] Bridged classic TypeScript API for Next.js 14",
);
