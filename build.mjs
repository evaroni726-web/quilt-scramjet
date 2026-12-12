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
  try {
    const entry = require.resolve(specifier);
    return path.dirname(entry);
  } catch {
    const pkgJson = require.resolve(`${specifier}/package.json`);
    const root = path.dirname(pkgJson);
    const dist = path.join(root, "dist");
    return fs.existsSync(dist) ? dist : root;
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

console.log("Built quilt-scramjet into dist/");
