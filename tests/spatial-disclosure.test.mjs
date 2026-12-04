import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Execute the actual probe predicate against retained nonzero rectangles, the
// browser condition that made hidden ward buttons look like 302px-tall rows.
const source = readFileSync(new URL('../scripts/spatial/spatial-probe.js', import.meta.url), 'utf8');
const context = { window: {} };
vm.runInNewContext(source.replace('window.__SPATIAL_MEASURE__ = measure;', 'window.testVisible = visible; window.__SPATIAL_MEASURE__ = measure;'), context);
const win = { getComputedStyle: () => ({ display: 'flex', visibility: 'visible', opacity: '1' }) };
function node(tag, parent = null) {
  const e = { tagName: tag, parentElement: parent, children: [], open: false,
    getBoundingClientRect: () => ({ width: 100, height: 302 }),
    contains(other) { for (let p = other; p; p = p.parentElement) if (p === this) return true; return false; } };
  parent?.children.push(e);
  return e;
}
test('closed disclosures exclude retained content rectangles but retain their summary', () => {
  const details = node('DETAILS'), summary = node('SUMMARY', details), label = node('SPAN', summary), button = node('BUTTON', details);
  assert.equal(context.window.testVisible(button, win), false);
  assert.equal(context.window.testVisible(summary, win), true);
  assert.equal(context.window.testVisible(label, win), true);
  details.open = true;
  assert.equal(context.window.testVisible(button, win), true);
});
test('an open nested disclosure remains hidden inside a closed outer disclosure', () => {
  const outer = node('DETAILS'); node('SUMMARY', outer);
  const inner = node('DETAILS', outer); inner.open = true;
  const button = node('BUTTON', inner);
  assert.equal(context.window.testVisible(button, win), false);
});
