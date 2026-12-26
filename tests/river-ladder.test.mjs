import test from "node:test";
import assert from "node:assert/strict";
import { riverLadder, riverChange } from "../public/river-ladder.js";
import { withPreviousReadings } from "../hydro.mjs";
import { isLocalHeadline } from "../news-local.mjs";

const t = { normal: 0.35, alert: 2.5, warning: 3, danger: 3.5 };

test("a river under danger shows the gap to the next level", () => {
  const l = riverLadder({ waterLevelM: 3.25, thresholds: t });
  assert.equal(l.band, "danger"); assert.equal(l.over, false); assert.equal(l.gapM, 0.25);
  assert.ok(l.fill > l.marks[1].at && l.fill < l.marks[2].at);
});

test("a river over danger shows how far over", () => {
  const l = riverLadder({ waterLevelM: 3.63, thresholds: t });
  assert.equal(l.over, true); assert.equal(l.gapM, 0.13); assert.ok(l.fill <= 100 && l.fill > l.marks[2].at);
});

test("no bar without a reading or with levels out of order", () => {
  assert.equal(riverLadder({ waterLevelM: null, thresholds: t }), null);
  assert.equal(riverLadder({ waterLevelM: 1, thresholds: { alert: 3, warning: 2, danger: 4 } }), null);
});

test("change is carried across builds and expires after six hours", () => {
  const before = [{ id: "a", waterLevelM: 3.1, observedAt: "26-12-2026 23:00" }];
  const [now] = withPreviousReadings([{ id: "a", waterLevelM: 3.25, observedAt: "27-12-2026 01:00" }], before);
  assert.deepEqual(riverChange(now), { cm: 15, since: "26-12-2026 23:00" });
  const [again] = withPreviousReadings([{ ...now, previous: undefined }], [now]);
  assert.deepEqual(riverChange(again), riverChange(now));
  assert.equal(riverChange({ ...now, observedAt: "27-12-2026 09:00" }), null);
});

test("state news counts as local only when the headline is about here", () => {
  assert.equal(isLocalHeadline({ title: "Mangsa banjir di Kuantan meningkat", source: "TVS Sarawak", isOfficial: true }), false);
  assert.equal(isLocalHeadline({ title: "Amaran ribut petir di Sarawak", source: "TVS Sarawak", isOfficial: true }), true);
  assert.equal(isLocalHeadline({ title: "Notis penutupan jalan", source: "MPP", isOfficial: true }), true);
  for (const title of ["Kuching floods", "Banjir Kuching", "Banjir di Batu Kitang pagi ini"]) assert.equal(isLocalHeadline({ title, source: "TVS Sarawak", isOfficial: true }), true, title);
  assert.equal(isLocalHeadline({ title: "Berita Sarawak", source: "TVS Sarawak", isOfficial: true }), false);
  assert.equal(isLocalHeadline({ title: "Rapid KL lanjut operasi", source: "Astro Awani" }), false);
});
