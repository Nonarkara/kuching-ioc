import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
test('reading surfaces override legacy mono faces with the requested Helvetica stack',async()=>{
  const css = await readFile(new URL('../public/styles.css',import.meta.url),'utf8');
  assert.match(css,/--font-sans: "Helvetica Neue", Helvetica, Arial/);
  assert.match(css,/--font-mono: "Helvetica Neue", Helvetica, Arial/);
  assert.match(css,/\.dashboard-shell \*.*\{[\s\S]*?font-family: var\(--font-sans\) !important/);
  assert.match(css,/PingFang SC/);
});

test('operational controls and primary summaries keep a readable minimum scale', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  const readingScale = css.slice(css.indexOf('Operational reading scale'));
  // Compact masthead (28 Sep 2026): chrome is quiet, not loud. The default
  // board reads in a war room at 1920×1080, so the masthead reserves only
  // ~30px for the title row and the controls sit at a thumb-friendly 22-28px.
  // The PHONE block (≤720px) still grows to 44-48px so a phone tap lands.
  assert.match(readingScale, /html,\s*body\s*\{\s*font-size:\s*16px/);
  assert.match(readingScale, /\.ctrl-btn,[\s\S]*?min-height:\s*22px;\s*font-size:\s*var\(--t-micro\)/);
  assert.match(readingScale, /\.brief-item[^}]*font-size:\s*var\(--t-body\)/);
  assert.match(readingScale, /@media \(max-width: 720px\)[\s\S]*?\.ctrl-btn,[\s\S]*?min-height:\s*48px;\s*font-size:\s*var\(--t-body\)/);
});

test('one type scale: pixel sizes live in the tokens, and the global box model parses', async () => {
  const read = (f) => readFile(new URL(`../public/${f}`, import.meta.url), 'utf8');
  const [styles, reading] = [await read('styles.css'), await read('reading.css')];
  for (const css of [styles, reading]) {
    const loose = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel, body]) => !/html,\s*body\s*$/.test(sel) && /font-size:\s*[\d.]+px/.test(body));
    assert.deepEqual(loose.map((m) => m[1].trim()), [], 'use --t-micro, --t-body or --t-display');
    // A stray "}" once swallowed "* { box-sizing: border-box }" for weeks.
    let depth = 0;
    for (const c of css.replace(/\/\*[\s\S]*?\*\//g, '')) { depth += c === '{' ? 1 : c === '}' ? -1 : 0; assert.ok(depth >= 0, 'unbalanced }'); }
    assert.equal(depth, 0);
  }
});

test("arrows and signs carry the text selector, or iOS draws them as emoji buttons", async () => {
  for (const file of ["app.js", "data.js", "research-tools.js"]) {
    const source = await readFile(new URL(`../public/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /[\u2197\u26A0\u25B6\u2139\u2708](?!\uFE0E)/, file);
  }
});
