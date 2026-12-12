// The flood headline rule and the river-model summary it reads. Pure: no network,
// no clock except the argument, so a past payload can be replayed in a test.
import { observationHealth, recentRiverReadings, warningHealth } from "./public/data-health.js";

const round = (value, digits = 0) => Number(value.toFixed(digits));

const FLOOD_ACTION_BANDS = {
  // Plain speech for a Secretary, not radio codes for an operator.
  normal:  { verb: "Rivers look fine", verbBm: "Sungai tenang",     verbZh: "河况平稳", scoreMin: 0,  tone: "good" },
  watch:   { verb: "Keep watching",    verbBm: "Terus pantau",      verbZh: "继续留意", scoreMin: 20, tone: "muted" },
  prepare: { verb: "Get ready",        verbBm: "Bersedia",          verbZh: "做好准备", scoreMin: 45, tone: "warn" },
  act:     { verb: "Act now",          verbBm: "Bertindak sekarang", verbZh: "立即行动", scoreMin: 70, tone: "alert" },
};

/**
 * Summarise one GloFAS point. Two numbers that must never be joined:
 * peakCms is the highest day of the main forecast; worstCaseCms is the highest
 * value reached by any single ensemble member over the same days. Publishing the
 * second as "peak" put "Get ready" on a calm board (29 Nov and 12 Dec 2026).
 */
export function summariseDischarge(forecast = []) {
  const top = (key) => forecast.reduce((best, day) =>
    Number.isFinite(day?.[key]) && (!best || day[key] > best[key]) ? day : best, null);
  const main = top("dischargeCms"), mean = top("meanCms"), wettest = top("maxCms");
  return {
    todayCms: forecast[0]?.dischargeCms ?? null,
    peakCms: main?.dischargeCms ?? null,
    peakDate: main?.date ?? null,
    peakMeanCms: mean?.meanCms ?? null,
    worstCaseCms: wettest?.maxCms ?? null,
    worstCaseDate: wettest?.date ?? null,
  };
}

// A flood in Miri, or a crowd "membanjiri" a school, is not evidence about Kuching.
// This check never changes the score; it only offers headlines to read.
const FLOOD_WORD = /\b(flood\w*|banjir|inundat\w*|evacu\w*|relief cent(?:re|er)s?|water levels?|paras air)\b|洪水|水患|水灾|淹水/i;
const PPS_OPEN = /\bPPS\b.*\b(opened|open|dibuka|mangsa)\b/;
const LOCAL_PLACE = /\b(kuching|padawan|bau|siburan|batu kawah?|batu kitang|maong|penrissen|matang|petra jaya|siniawan|satok|stapok|stampin|mambong|desa wira|kota sentosa|kampung git|buso|bengoh|semeba|telaga air)\b|古晋|巴达旺|石隆门/i;
export function isLocalFloodNews(text) { return (FLOOD_WORD.test(text) || PPS_OPEN.test(text)) && LOCAL_PLACE.test(text); }

function floodActionBand(score) {
  if (score >= FLOOD_ACTION_BANDS.act.scoreMin) return "act";
  if (score >= FLOOD_ACTION_BANDS.prepare.scoreMin) return "prepare";
  if (score >= FLOOD_ACTION_BANDS.watch.scoreMin) return "watch";
  return "normal";
}

export function floodActionRule({ infobanjir, weather, floodForecast, metWarnings, news }, now = new Date()) {
  const stations = infobanjir?.stations || [];
  const padawan = stations.filter((s) => s.focus === "padawan");
  const at = now.getTime();
  const scoredStations = recentRiverReadings(infobanjir, "padawan", at);
  const metroStations = recentRiverReadings(infobanjir, "greater_kuching", at).filter((s) => s.focus !== "padawan");
  const order = ["normal", "alert", "warning", "danger"];
  const highest = (list) => list.reduce((acc, s) => (!acc || order.indexOf(s.band) > order.indexOf(acc.band) ? s : acc), null);
  // Each signal carries its own score, so the reason shown is the one that decided.
  const signals = [];
  const add = (points, text, code = null) => signals.push({ points, text, code });
  const dayMonth = (iso) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso || ""); return m ? ` (${Number(m[2])}/${Number(m[1])})` : ""; };

  // Padawan rivers. An observed river at Alert is "Get ready" by itself.
  const worst = highest(scoredStations);
  const elevated = scoredStations.filter((s) => s.band !== "normal");
  if (elevated.length) add({ alert: 50, warning: 70, danger: 95 }[worst.band], `${worst.name} at ${worst.bandLabel} (${worst.waterLevelM} m)`);

  // A high reading that stopped updating is not an all-clear: hold "Get ready" for a day.
  const lostHigh = padawan.filter((s) => {
    const { ageMinutes } = observationHealth(s, at);
    return order.indexOf(s.band) > 0 && ageMinutes > 120 && ageMinutes <= 24 * 60;
  });
  const lost = highest(lostHigh);
  if (lost) add(50, `${lost.name} was last read at ${lost.bandLabel} (${lost.observedAt}). No newer reading has arrived`);

  // City and coastal gauges: several sit near Alert on ordinary tides, so they
  // are named and watched; only Danger asks Padawan to prepare.
  const metro = highest(metroStations.filter((s) => s.band !== "normal"));
  if (metro) add({ alert: 25, warning: 35, danger: 50 }[metro.band], `${metro.name} (${metro.council || "city"}) at ${metro.bandLabel} (${metro.waterLevelM} m)`);

  // Rain: the wettest of the day's forecast, the next six hours, and the gauges.
  const liveWeather = weather?.status === "live";
  const rainDay = liveWeather ? weather.daily?.rainTotalMm ?? null : null;
  const rain6h = liveWeather && Array.isArray(weather.nextHours)
    ? round(weather.nextHours.reduce((sum, hour) => sum + (hour.precipitationMm || 0), 0), 1) : null;
  const wetGauge = padawan.filter((s) => !observationHealth(s, at).uncertain && s.rainfallTodayMm > 0 && s.rainfallTodayMm < 800)
    .reduce((acc, s) => (!acc || s.rainfallTodayMm > acc.rainfallTodayMm ? s : acc), null);
  const rain = [
    [rainDay, (mm) => `Rain forecast ${mm} mm today`],
    [rain6h, (mm) => `Rain forecast ${mm} mm in the next 6 hours`],
    [wetGauge?.rainfallTodayMm ?? null, (mm) => wetGauge.rainfallObserved ? `${mm} mm of rain recorded today at ${wetGauge.name}` : `Rain forecast ${mm} mm today near ${wetGauge.name}`],
  ].filter(([mm]) => mm != null).sort((x, y) => y[0] - x[0])[0];
  if (rain && rain[0] >= 50) add(55, rain[1](round(rain[0])));
  else if (rain6h != null && rain6h >= 15) add(35, `Rain forecast ${rain6h} mm in the next 6 hours`);
  else if (rain && rain[0] >= 25) add(30, rain[1](round(rain[0])));

  // River model. peakCms is the main forecast and peakMeanCms the ensemble average;
  // either may ask people to prepare. worstCaseCms is one ensemble member and may
  // only keep the board watching, unless the main forecast itself is missing.
  // 250 and 200 m³/s are this board's own marks; no agency threshold is published.
  const { peakCms: peak, peakDate, peakMeanCms: mean, todayCms: todayQ, worstCaseCms: worstCase } = floodForecast || {};
  if (peak >= 250) add(50, `River forecast peaks at ${peak} m³/s${dayMonth(peakDate)}`);
  else if (mean >= 250) add(50, `Average of the river model runs peaks at ${mean} m³/s`);
  else if (peak == null && worstCase >= 250) add(50, `Main river forecast is missing. The wettest model run reaches ${worstCase} m³/s`);
  else if (todayQ >= 200) add(35, `River model flow ${todayQ} m³/s today`);
  else if (worstCase >= 250) add(25, `Main river forecast peaks at ${peak} m³/s. The wettest model run reaches ${worstCase} m³/s`, "model-worst-case");

  // Northeast monsoon floor (Nov–Feb) — never imply the season is "over".
  const month = now.getUTCMonth() + 1;
  if (month >= 11 || month <= 2) add(20, "Northeast monsoon window — stay informed");
  // Missing gauges can never read as "Rivers look fine".
  if (!scoredStations.length || scoredStations.length < padawan.length) add(20, `Recent readings from ${scoredStations.length} of ${padawan.length} Padawan gauges`);
  // Bulletin text matches supply regional context and carry no score.
  if (warningHealth(metWarnings, at).state === "active") add(0, "Check MET Malaysia bulletins for affected areas and times");

  signals.sort((x, y) => y.points - x.points);
  const score = signals[0]?.points ?? 0;
  const drivers = signals.map((x) => x.text);
  const near = [...new Set([...elevated, ...lostHigh].map((s) => s.name))].slice(0, 3).join(", ");

  const band = floodActionBand(score);
  const meta = FLOOD_ACTION_BANDS[band];
  const floodNews = (news?.items || []).filter((n) =>
    isLocalFloodNews(`${n.title || ""} ${n.summary || ""}`),
  ).slice(0, 4);

  let reality = "CALM";
  const measuredBand = worst?.band || "reference";
  if (!scoredStations.length || scoredStations.length < padawan.length) reality = "VERIFY GAUGES";
  else if (floodNews.length > 0) reality = "CROSS-CHECK";
  else if (measuredBand !== "normal") reality = "ELEVATED GAUGE";

  const checklists = {
    normal: [
      "Review Batu Kitang and Desa Wira gauges and check official guidance before choosing action.",
      "Drainage crews stay on routine sweeps along Penrissen / Batu Kawa.",
    ],
    watch: [
      "Check iHYDRO Padawan gauges twice today (Batu Kitang, Batu Kawa, Desa Wira, Siniawan).",
      "Pre-position one mobile crew for Penrissen / Kota Padawan ponding.",
      "Share status with MBKS — Maong backflow crosses the council line.",
    ],
    prepare: [
      // Residents are asked to move belongings only near a river observed high.
      near
        ? `Ask riverside homes near ${near} to raise valuables and electrics.`
        : `Check the Padawan gauges every hour. No recent Padawan reading is at Alert (${scoredStations.length} of ${padawan.length} reporting).`,
      "Confirm JPAM PPS open/closed status before directing residents.",
      "Clear critical drains: Penrissen, Batu Kawa, Sg. Maong junctions.",
      "Brief ward councillors in flood-prone localities (Wards H / I / NPQ).",
    ],
    act: [
      "Follow JPAM / district official instructions — this board does not issue evacuation orders.",
      "Open nearest standby PPS only when JPAM activates it; use hotlines below.",
      "Check Penrissen, Batu Kawa and Satok roads. Close any that are flooded and publish diversions.",
      "Coordinate MPP + MBKS + DBKU — treat the basin as one system.",
    ],
  };

  return {
    status: infobanjir?.status || "reference",
    updatedAt: now.toISOString(),
    score,
    band,
    verb: meta.verb,
    verbBm: meta.verbBm,
    verbZh: meta.verbZh,
    tone: meta.tone,
    reason: score > 0 ? drivers[0] : "Recent Padawan gauge readings are below Alert.",
    // The client words this one itself, in the reader's language.
    reasonCode: signals[0]?.code ?? null,
    drivers: drivers.slice(0, 5),
    checklist: checklists[band],
    worstStation: (() => {
      const s = elevated.length ? worst : lost || metro || worst;
      return s ? { id: s.id, name: s.name, band: s.band, level: s.waterLevelM, council: s.council } : null;
    })(),
    padawanLive: infobanjir?.padawanLiveCount ?? scoredStations.length,
    metroLive: infobanjir?.liveCount ?? 0,
    realityCheck: {
      verdict: reality,
      newsCount: floodNews.length,
      measuredBand,
      headlines: floodNews.map((n) => ({ title: n.title, source: n.source, url: n.url || n.link || null })),
    },
    confidence: `${scoredStations.length}/${padawan.length} Padawan gauges with recent classified observations`,
  };
}
