// Runs the real server from a scratch copy with every upstream stubbed to fail.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const port = 20000 + (process.pid % 20000);
const base = `http://127.0.0.1:${port}`;

test("the live server shares fetches, retries failures soon, and survives a missing page file", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "kuching-server-"));
  for (const f of await fs.readdir(root)) if (/\.mjs$|^package\.json$/.test(f)) await fs.copyFile(path.join(root, f), path.join(dir, f));
  await fs.cp(path.join(root, "data"), path.join(dir, "data"), { recursive: true });
  await fs.cp(path.join(root, "public"), path.join(dir, "public"), { recursive: true, filter: (p) => !/public\/(assets|data|api)(\/|$)/.test(p) });
  await fs.writeFile(path.join(dir, "stub.mjs"),
    `globalThis.fetch = async (u) => { console.log("UPSTREAM " + u); await new Promise((r) => setTimeout(r, 150)); return new Response("down", { status: 503 }); };`);
  const child = spawn(process.execPath, ["--import", "./stub.mjs", "server.mjs"], { cwd: dir, env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" } });
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  t.after(async () => { child.kill(); await fs.rm(dir, { recursive: true, force: true }); });
  for (let i = 0; i < 100 && !log.includes("listening"); i += 1) await new Promise((r) => setTimeout(r, 50));

  const calls = () => (log.match(/^UPSTREAM /gm) || []).length;
  const layer = await fetch(`${base}/api/layers/transit`);
  const one = calls();
  assert.ok(one > 0, `the stub saw the upstream call\n${log}`);
  assert.equal((await layer.json()).status, "offline", "a failed layer says so, which also shortens its cache");
  assert.equal(layer.headers.get("cache-control"), "no-store");

  await Promise.all(Array.from({ length: 10 }, () => fetch(`${base}/api/layers/land_use`).then((r) => r.text())));
  assert.equal(calls() - one, one, "ten callers at once cost one round of upstream requests");

  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  const csp = page.headers.get("content-security-policy");
  assert.doesNotMatch(csp, /unpkg/); // Leaflet is served from our own files
  assert.doesNotMatch(csp, /upgrade-insecure|script-src [^;]*https:\/\/(unpkg\.com|cdn\.jsdelivr\.net)[ ;]/);

  const file = path.join(dir, "public/index.template.html");
  await fs.rename(file, `${file}.away`);
  assert.equal((await fetch(`${base}/`)).status, 500);
  await fs.rename(`${file}.away`, file);
  assert.equal((await fetch(`${base}/`)).status, 200, "the same process is still serving");
  assert.equal(child.exitCode, null);
});
