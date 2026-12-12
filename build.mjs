import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const distDir = path.resolve("dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

function resolvePkgDist(specifier) {
  // Prefer the package's dist/ directory if it exists
  try {
    const pkgJson = require.resolve(`${specifier}/package.json`);
    const root = path.dirname(pkgJson);
    const dist = path.join(root, "dist");
    if (fs.existsSync(dist) && fs.statSync(dist).isDirectory()) {
      return dist;
    }
  } catch {}
  try {
    const entry = require.resolve(specifier);
    return path.dirname(entry);
  } catch {
    const direct = path.resolve("node_modules", ...specifier.split("/"), "dist");
    if (fs.existsSync(direct)) return direct;
    throw new Error(`Could not locate dist directory for ${specifier}`);
  }
}

// Copy public shell (go.html, index.html, sw.js, _headers)
copyDir(path.resolve("public"), distDir);

// Copy Scramjet 2 engine + WASM
let scramDir;
try {
  const mod = await import("@mercuryworkshop/scramjet/path");
  scramDir = mod.scramjetPath || mod.default;
} catch {
  scramDir = resolvePkgDist("@mercuryworkshop/scramjet");
}
copyDir(scramDir, path.join(distDir, "scram"));

// Copy Controller, Utils, and Libcurl transport
copyDir(resolvePkgDist("@mercuryworkshop/scramjet-controller"), path.join(distDir, "controller"));
copyDir(resolvePkgDist("@mercuryworkshop/scramjet-utils"), path.join(distDir, "utils"));
copyDir(resolvePkgDist("@mercuryworkshop/libcurl-transport"), path.join(distDir, "libcurl"));

// Verify required files exist
const required = [
  "controller/controller.api.js",
  "controller/controller.sw.js",
  "scram/scramjet.js",
  "scram/scramjet.wasm"
];
for (const rel of required) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    console.error("Missing expected build file:", rel);
    console.error("dist/controller:", fs.existsSync(path.join(distDir, "controller")) ? fs.readdirSync(path.join(distDir, "controller")) : "MISSING");
    console.error("dist/scram:", fs.existsSync(path.join(distDir, "scram")) ? fs.readdirSync(path.join(distDir, "scram")) : "MISSING");
    process.exit(1);
  }
}

console.log("Built quilt-scramjet into dist/ successfully.");
