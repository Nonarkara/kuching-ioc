import test from 'node:test';
import assert from 'node:assert/strict';
import { compactNrebObservation } from '../public/evidence.js';

test('compact haze time retains observation date and Malaysia zone in every language', () => {
  const raw = '25 October 2026, Sunday 10:00 P.M.';
  for (const lang of ['en', 'ms', 'zh']) {
    const display = compactNrebObservation(raw, lang);
    assert.match(display, /2026/);
    assert.match(display, /22:00/);
    assert.match(display, /MYT$/);
    assert.ok(display.length < raw.length);
  }
  assert.equal(compactNrebObservation('unrecognized source time'), 'unrecognized source time');
  assert.equal(compactNrebObservation(null), '');
});
