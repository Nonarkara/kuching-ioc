import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

// A merge on 4 Dec 2026 silently restored the June CLAUDE.md. It told every agent
// the site ran on Fly.io and GitHub Pages and to hand-edit a generated file.
const doc = readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8");
test("CLAUDE.md describes the deployment that exists", () => {
  assert.match(doc, /kuching\.nonarkara\.org/);
  assert.match(doc, /Cloudflare Pages/);
  assert.doesNotMatch(doc, /fly\.toml|fly deploy|nonarkara\.github\.io|Liquid Glass/);
});
test("CLAUDE.md sends layout edits to the template, and its key files exist", () => {
  assert.match(doc, /index\.template\.html/);
  for (const f of ["flood-action.mjs", "build.mjs", "server.mjs", "public/reading.css", "public/index.template.html", "docs/MSH-LAW.md", "STYLE.md"]) {
    assert.ok(doc.includes(f.replace("public/", "")), `CLAUDE.md no longer mentions ${f}`);
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} is missing`);
  }
});
