// UI coverage checks are not a flood model or an agency freshness standard.
import { malaysiaTime } from './met-weather.js?v=20261212';
export { malaysiaTime };
import { nrebObservationTime } from './evidence.js';

// Keep these operational sources visible in receipts even on older payloads.
export const HEALTH_SOURCE_KEYS = Object.freeze(['did-ihydro', 'official-warnings', 'doe-apims', 'rain-regime', 'jkm-pps']);

// Conservative UI review window, not a JPS flood or freshness standard.
export function observationHealth(station, now = Date.now()) {
  const time = malaysiaTime(station?.observedAt);
  const ageMinutes = Number.isFinite(time) ? (now - time) / 60000 : null;
  const status = ageMinutes === null ? 'unknown' : ageMinutes < -5 ? 'future' : ageMinutes > 120 ? 'stale' : 'recent';
  return { ageMinutes, status, uncertain: status !== 'recent' };
}

export function recentRiverReadings(hydro, scope = 'greater_kuching', at = Date.now()) {
  if (['offline', 'reference', 'error'].includes(hydro?.status)) return [];
  return (hydro?.stations || []).filter(station =>
    (scope !== 'padawan' || station.focus === 'padawan')
    && Number.isFinite(station.waterLevelM)
    && ['normal', 'alert', 'warning', 'danger'].includes(station.band)
    && !observationHealth(station, at).uncertain);
}

export function warningHealth(met, now = Date.now()) {
  const status = met?.status;
  const age = (now - malaysiaTime(met?.updatedAt)) / 60000;
  const hasFullWindows = Array.isArray(met?.bulletins);
  const records = hasFullWindows ? met.bulletins : Array.isArray(met?.items) ? met.items : [];
  const windows = records.map(item => ({
    item,
    start: malaysiaTime(item?.validFrom),
    end: malaysiaTime(item?.validTo),
  })).filter(({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && start <= end);
  const items = windows.filter(({ start, end }) => start <= now && now <= end).map(({ item }) => item);
  let state;
  if (!['live', 'clear', 'partial'].includes(status)) state = 'offline';
  else if (!Number.isFinite(age) || age < -5 || age > 120) state = 'stale';
  else if (status === 'partial' || records.length !== windows.length
    || (!hasFullWindows && (status === 'live' && !records.length || met.activeCount !== records.length))) state = items.length ? 'active' : 'partial';
  else state = items.length ? 'active' : 'clear';
  const uncertain = state !== 'active' && state !== 'clear';
  // A dated warning in force is shown even when another row could not be read;
  // `incomplete` says there may be more. Hiding it would be the worse error.
  const incomplete = state === 'active' && (status === 'partial' || records.length !== windows.length || (!hasFullWindows && met.activeCount !== records.length));
  return { uncertain, incomplete, state, activeCount: uncertain ? null : items.length, items, scope: 'regional-text' };
}

export function dataHealth(payload = {}, scope = 'padawan', now = Date.now()) {
  const time = Date.parse(payload.generatedAt);
  const ageHours = Number.isFinite(time) ? (now - time) / 3600000 : null;
  const outdated = ageHours === null || ageHours < -0.1 || ageHours > 6;
  const stations = (payload.infobanjir?.stations || []).filter(s => scope !== 'padawan' || s.focus === 'padawan');
  const readings = stations.filter(s => typeof s.waterLevelM === 'number' && Number.isFinite(s.waterLevelM));
  const ranks = { normal: 0, alert: 1, warning: 2, danger: 3 };
  const classified = readings.filter(s => Object.hasOwn(ranks, s.band));
  const outdatedReadings = readings.filter(s => observationHealth(s, now).uncertain).length;
  const highest = classified.reduce((band, s) => ranks[s.band] > ranks[band] ? s.band : band, 'normal');
  return { ageHours, outdated, count: readings.length, total: stations.length,
    highest, classified: classified.length, outdatedReadings,
    uncertain: outdated || readings.length === 0 || readings.length < stations.length * (scope === 'padawan' ? 1 : 0.9) || classified.length !== readings.length
      || outdatedReadings > 0 || ['offline', 'reference', 'error'].includes(payload.infobanjir?.status) };
}

// Machine-readable health document written at bake time to public/health.json.
// Uses only data already present in the baked dashboard payload (no new fetches).
// Open-Meteo returns local Malaysia time with no zone ("2026-11-29T21:15") and
// iHYDRO returns "29-11-2026 21:15". Both become ISO with +08:00, or null, so a
// consumer parsing as UTC cannot read a reading as 8 hours fresher than it is.
function myt(value) {
  const s = String(value || '').trim();
  if (!Number.isFinite(malaysiaTime(s))) return null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+08:00`;
  m = s.match(/^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00+08:00`;
  return null;
}
function latestStation(stations) {
  const times = (Array.isArray(stations) ? stations : []).map((st) => myt(st?.observedAt)).filter(Boolean);
  return times.length ? times.sort().at(-1) : null;
}

function observedIso(value) {
  const time = malaysiaTime(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export function buildHealthPayload(payload = {}, { buildId = null, bakedAt = null, snapshotHash = null } = {}) {
  const apimsConfigured = payload.apims?.tokenMode === 'configured';
  const apimsStatus = payload.apims?.tokenMode === 'demo' ? 'unconfigured' : payload.apims?.status;
  // observed_at is only ever a real observation time from the source. Where the
  // payload carries none, it is null; when the board fetched it is fetched_at.
  const observedById = {
    'open-meteo-weather': myt(payload.climate?.weather?.observedAt),
    'open-meteo-air': myt(payload.climate?.air?.observedAt),
    'did-ihydro': latestStation(payload.infobanjir?.stations),
    'doe-apims': apimsConfigured ? observedIso(payload.apims?.worst?.observedAt) : null,
    'nreb-api': (() => {
      const time = nrebObservationTime(payload.nrebApi?.takenAt);
      return time === null ? null : new Date(time).toISOString();
    })(),
  };
  const fetchedById = {
    'open-meteo-weather': payload.climate?.weather?.updatedAt,
    'open-meteo-air': payload.climate?.air?.updatedAt,
    'did-ihydro': payload.infobanjir?.updatedAt,
    'official-warnings': payload.metWarnings?.status === 'unavailable' ? null : payload.metWarnings?.updatedAt,
    'nreb-api': payload.nrebApi?.fetchedAt,
    'doe-apims': apimsConfigured ? payload.apims?.updatedAt : null,
    'rain-regime': payload.rainRegime?.updatedAt,
    'jkm-pps': payload.reliefCentres?.status === 'live' ? payload.reliefCentres.updatedAt : null,
    'infobanjir-catchment': payload.infobanjir?.catchmentFetchedAt,
    'firms-borneo': payload.regionalFires?.updatedAt,
    'tide': payload.tide?.updatedAt,
  };
  const domainStatus = {
    'did-ihydro': payload.infobanjir?.status,
    'official-warnings': payload.metWarnings?.status,
    'doe-apims': apimsStatus,
    'rain-regime': payload.rainRegime?.status,
    'jkm-pps': payload.reliefCentres?.status === 'live' ? 'official' : payload.reliefCentres?.status,
    'mpp-coverage': payload.mppCoverage?.status === 'retained' ? 'retained' : null,
    'mpp-service-ledger': payload.mppService?.status === 'retained' ? 'retained' : null,
  };
  const entry = (key, status) => ({
    key,
    observed_at: observedById[key] || null,
    fetched_at: fetchedById[key] || null,
    status,
  });

  const seen = new Set();
  const sources = [];
  for (const s of Array.isArray(payload.sources) ? payload.sources : []) {
    const key = String(s?.id || '').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    sources.push(entry(key, domainStatus[key] || s.status || 'unknown'));
  }
  for (const key of HEALTH_SOURCE_KEYS) {
    if (!seen.has(key)) {
      seen.add(key);
      sources.push(entry(key, domainStatus[key] || 'unknown'));
    }
  }

  return {
    service: 'kuching-ioc',
    build_id: buildId || null,
    baked_at: bakedAt || payload.generatedAt || null,
    ...(snapshotHash ? { snapshot_hash: snapshotHash } : {}),
    sources,
  };
}
