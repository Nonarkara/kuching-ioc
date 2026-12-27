// Where a river stands against DID's own alert, warning and danger levels.
// Pure: the card and the gauge list draw it, tests replay it.
const LEVELS = ["alert", "warning", "danger"];

// null when the reading or the levels are missing or out of order: draw no bar.
export function riverLadder(s) {
  const t = s?.thresholds || {}, level = s?.waterLevelM;
  const marks = LEVELS.map((band) => t[band]);
  if (!Number.isFinite(level) || !marks.every(Number.isFinite) || !(marks[0] < marks[1] && marks[1] < marks[2])) return null;
  // ponytail: the bar starts at DID's normal level (or one step under alert), not at the river bed.
  const low = Math.min(level, Number.isFinite(t.normal) && t.normal < marks[0] ? t.normal : marks[0] - (marks[2] - marks[0]));
  const high = Math.max(level, marks[2]) + (marks[2] - low) * 0.06;
  const at = (v) => Math.round(((v - low) / (high - low)) * 1000) / 10;
  const next = LEVELS.find((band) => level < t[band]);
  const band = next ?? "danger";
  return { fill: at(level), marks: LEVELS.map((b) => ({ band: b, at: at(t[b]) })),
    band, over: !next, gapM: Math.round(Math.abs(t[band] - level) * 100) / 100 };
}

// DID writes "27-12-2026 01:00" in Malaysia time.
const myt = (text) => {
  const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})/.exec(text || "");
  return m ? Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00+08:00`) : NaN;
};

// Change since the reading before this one. Older than 6 hours is history, not a trend.
export function riverChange(s) {
  const p = s?.previous, gap = myt(s?.observedAt) - myt(p?.observedAt);
  if (!Number.isFinite(s?.waterLevelM) || !Number.isFinite(p?.levelM) || !(gap > 0 && gap <= 6 * 3600000)) return null;
  return { cm: Math.round((s.waterLevelM - p.levelM) * 100), since: p.observedAt };
}
