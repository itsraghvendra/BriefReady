// Explicit owner-only release step. Never run on an unaudited history.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  cpSync,
  mkdtempSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (
  process.argv[2] !== "--export-audited-history" ||
  git("status", "--porcelain") ||
  git("rev-parse", "main") !== git("rev-parse", "HEAD")
)
  throw Error("Requires clean main and explicit release flag");
const out = "dist/source";
mkdirSync(out, { recursive: true });
git("bundle", "create", out + "/BriefReady.bundle", "main", "HEAD");
git(
  "archive",
  "--format=zip",
  "--prefix=BriefReady/",
  "-o",
  out + "/BriefReady.zip",
  "HEAD",
);
const tmp = mkdtempSync(join(tmpdir(), "briefready-"));
git(
  "clone",
  "--bare",
  "--no-local",
  "--single-branch",
  "--branch",
  "main",
  ".",
  tmp,
);
git("-C", tmp, "update-server-info");
for (const f of ["HEAD", "info/refs", "objects"])
  cpSync(join(tmp, f), out + "/" + f, { recursive: true });
const safe = (t) =>
  t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const files = git("ls-files")
  .split("\n")
  .sort((a, b) =>
    a === "README.md" ? -1 : b === "README.md" ? 1 : a.localeCompare(b),
  );
writeFileSync(
  out + "/index.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BriefReady source repository</title>
<style>body{font:16px/1.6 system-ui;color:#1b1935;background:#f8f7ff;max-width:960px;padding:4%;margin:auto}h1{letter-spacing:-.04em}a{color:#5630d4}nav{display:flex;flex-wrap:wrap;gap:18px}summary{cursor:pointer;font-weight:600}details{background:white;padding:16px;border:1px solid #dedbea;border-radius:10px;margin:8px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 monospace}</style>
<a href="/">BriefReady</a><h1>Source repository</h1><p>NullAssumption / main / ${git("rev-parse", "--short", "HEAD")}</p>
<nav><a href="/source/BriefReady.zip" download>Download source ZIP</a><a href="/source/BriefReady.bundle" download>Download Git bundle with history</a></nav>
<p>Download the bundle, then run <code>git clone BriefReady.bundle BriefReady</code>. From the new folder run <code>npm ci</code> and <code>npm start</code>.</p>
<details><summary>Commit history</summary><pre>${safe(git("log", "--pretty=format:%h  %aI  %an  %s"))}</pre></details>
<h2>Files</h2>${files.map((f) => "<details><summary>" + safe(f) + "</summary><pre>" + safe(readFileSync(f, "utf8")) + "</pre></details>").join("")}</html>`,
);
