import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const run = (script, args, env) => execFileSync("bash", [join(root, "scripts", script), ...args], { env: { ...process.env, ...env }, encoding: "utf8" });
const sandbox = (t) => {
  const home = mkdtempSync(join(tmpdir(), "kuching-timer-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  return home;
};

test("a clone on an external drive runs the timer from the system disk; a local clone runs its own script", (t) => {
  const HOME = sandbox(t);
  const plist = (EXTERNAL_PREFIX) => run("install-refresh-timer.sh", ["--print"], { HOME, EXTERNAL_PREFIX });
  const external = plist(join(root, ".."));
  assert.ok(external.includes(`<string>${HOME}/Library/Application Support/kuching-refresh/refresh-pages.sh</string>`));
  assert.ok(plist("/nowhere").includes(`<string>${root}/scripts/refresh-pages.sh</string>`));
  assert.equal(existsSync(join(HOME, "Library")), false, "--print changes nothing");
});

test("the refresh script reads nothing from the repo, so the copy is complete", () => {
  const code = readFileSync(join(root, "scripts/refresh-pages.sh"), "utf8").replace(/^\s*#.*$/gm, "");
  assert.doesNotMatch(code, /\$0|BASH_SOURCE|dirname|\bsource |\bcd /);
});

test("a dry run on a stale bake says what it would do and triggers nothing", (t) => {
  const HOME = sandbox(t);
  const calls = join(HOME, "gh-calls");
  mkdirSync(join(HOME, ".local/bin"), { recursive: true });
  writeFileSync(join(HOME, ".local/bin/gh"), `#!/bin/sh\necho "$@" >> "${calls}"\necho 0\n`);
  chmodSync(join(HOME, ".local/bin/gh"), 0o755);
  const health = join(HOME, "health.json");
  const bake = (baked_at) => {
    writeFileSync(health, JSON.stringify({ baked_at }));
    return run("refresh-pages.sh", [], { HOME, HEALTH_URL: `file://${health}`, DRY_RUN: "1" });
  };
  assert.match(bake("2020-01-01T00:00:00Z"), /would trigger a re-bake \(dry run\)/);
  assert.match(bake(new Date().toISOString()), /nothing to do/);
  assert.doesNotMatch(readFileSync(calls, "utf8"), /workflow run/);
});
