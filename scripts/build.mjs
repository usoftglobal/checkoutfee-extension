import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const releaseDir = path.join(rootDir, "release");

const manifest = JSON.parse(readFileSync(path.join(rootDir, "manifest.json"), "utf8"));
const version = manifest.version || "1.0.0";
const zipPath = path.join(releaseDir, `checkoutfee-extension-v${version}.zip`);

rmSync(distDir, { recursive: true, force: true });
mkdirSync(path.join(distDir, "icons"), { recursive: true });
mkdirSync(releaseDir, { recursive: true });

cpSync(path.join(rootDir, "manifest.json"), path.join(distDir, "manifest.json"));
for (const file of ["popup.html", "popup.js", "calculator.js", "data.js", "styles.css"]) {
  cpSync(path.join(rootDir, "src", file), path.join(distDir, file));
}
cpSync(path.join(rootDir, "assets/icons"), path.join(distDir, "icons"), { recursive: true });

if (existsSync(zipPath)) {
  rmSync(zipPath, { force: true });
}
execFileSync("zip", ["-rq", zipPath, "."], { cwd: distDir });
console.log(`Built dist/ and packaged ${zipPath}`);
