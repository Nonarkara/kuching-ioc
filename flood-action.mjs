// The flood headline rule and the river-model summary it reads. Pure: no network,
// no clock except the argument, so a past payload can be replayed in a test.
import { recentRiverReadings, warningHealth } from "./public/data-health.js";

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
  const main = top("dischargeCms"), wettest = top("maxCms");
  return {
    todayCms: forecast[0]?.dischargeCms ?? null,
    peakCms: main?.dischargeCms ?? null,
    peakDate: main?.date ?? null,
    worstCaseCms: wettest?.maxCms ?? null,
    worstCaseDate: wettest?.date ?? null,
  };
}

// A flood in Miri, or a crowd "membanjiri" a school, is not evidence about Kuching.
const FLOOD_WORD = /\b(floods?|flooded|flooding|flash floods?|banjir|inundat\w*|PPS|evacuees?|relief cent(?:re|er)s?|water levels?|paras air)\b|水灾|淹水/i;
const LOCAL_PLACE = /\b(kuching|padawan|bau|siburan|batu kawah?|batu kitang|maong|penrissen|matang|petra jaya|siniawan|satok|stapok|stampin|mambong|desa wira)\b|古晋|巴达旺/i;
export function isLocalFloodNews(text) { return FLOOD_WORD.test(text) && LOCAL_PLACE.test(text); }

function floodActionBand(score) {
  if (score >= FLOOD_ACTION_BANDS.act.scoreMin) return "act";
  if (score >= FLOOD_ACTION_BANDS.prepare.scoreMin) return "prepare";
  if (score >= FLOOD_ACTION_BANDS.watch.scoreMin) return "watch";
  return "normal";
}

export function floodActionRule({ infobanjir, weather, floodForecast, metWarnings, news }, now = new Date()) {
  const stations = infobanjir?.stations || [];
  const padawan = stations.filter((s) => s.focus === "padawan");
  const scoredStations = recentRiverReadings(infobanjir, "padawan", now.getTime());
  // An observed river at Alert outranks any model: it is "Get ready" by itself.
  const bandScore = { normal: 0, alert: 50, warning: 70, danger: 95, reference: 0 };
  let score = 0;
  const drivers = [];

  const worst = scoredStations.reduce((acc, s) => {
    const order = ["normal", "alert", "warning", "danger"];
    if (!acc) return s;
    return order.indexOf(s.band) > order.indexOf(acc.band) ? s : acc;
  }, null);

  if (worst) {
    score = Math.max(score, bandScore[worst.band] || 0);
    if (worst.band !== "normal") {
      drivers.push(`${worst.name} at ${worst.bandLabel} (${worst.waterLevelM} m)`);
    }
  }

  const rain6h = weather?.status === "live" && Array.isArray(weather.nextHours)
    ? round(weather.nextHours.reduce((sum, hour) => sum + (hour.precipitationMm || 0), 0), 1)
    : null;
  const rainToday = (weather?.status === "live" ? weather.daily?.rainTotalMm : null)
    ?? scoredStations.reduce((m, s) => Math.max(m, s.rainfallTodayMm || 0), 0);
  if (rainToday >= 50) { score = Math.max(score, 55); drivers.push(`Basin rain ${round(rainToday, 0)} mm today`); }
  else if (rainToday >= 25) { score = Math.max(score, 30); drivers.push(`Basin rain ${round(rainToday, 0)} mm today`); }
  else if (rain6h != null && rain6h >= 15) { score = Math.max(score, 35); drivers.push(`${rain6h} mm rain / 6h`); }

  // peakCms is the main forecast. worstCaseCms is one ensemble member: it may
  // keep the board watching, never tell people to prepare. The 250 and 200 m³/s
  // marks are this board's own heuristics; no agency threshold is published.
  const peak = floodForecast?.peakCms;
  const todayQ = floodForecast?.todayCms;
  const worstCase = floodForecast?.worstCaseCms;
  if (peak != null && peak >= 250) { score = Math.max(score, 50); drivers.push(`River model peak ${peak} m³/s in the main forecast`); }
  else if (todayQ != null && todayQ >= 200) { score = Math.max(score, 35); drivers.push(`River model flow ${todayQ} m³/s today`); }
  else if (worstCase != null && worstCase >= 250) { score = Math.max(score, 25); drivers.push(`Main river forecast peaks at ${peak} m³/s. The wettest model run reaches ${worstCase} m³/s`); }

  // Bulletin text matches supply regional context. The flood score uses basin
  // readings and models, which have a location and a defined relationship.
  if (warningHealth(metWarnings).state === "active") {
    drivers.push("Check MET Malaysia bulletins for affected areas and times");
  }

  // Northeast monsoon floor (Nov–Feb) — never imply the season is "over".
  const month = now.getUTCMonth() + 1;
  const monsoon = month >= 11 || month <= 2;
  if (monsoon && score < 20) {
    score = 20;
    drivers.push("Northeast monsoon window — stay informed");
  }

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
      // Residents are asked to move belongings only when a river is observed high.
      measuredBand !== "normal" && measuredBand !== "reference"
        ? "Raise valuables / electrics in Desa Wira, Sinar Budi Baru, and riverside kampungs."
        : scoredStations.length
          ? "Check the Padawan gauges every hour. No recent gauge reading is at Alert."
          : "Check the Padawan gauges first. No recent reading has reached this board.",
      "Confirm JPAM PPS open/closed status before directing residents.",
      "Clear critical drains: Penrissen, Batu Kawa, Sg. Maong junctions.",
      "Brief ward councillors in flood-prone localities (Wards H / I / NPQ).",
    ],
    act: [
      "Follow JPAM / district official instructions — this board does not issue evacuation orders.",
      "Open nearest standby PPS only when JPAM activates it; use hotlines below.",
      "Close flooded road segments (Penrissen, Batu Kawa, Satok) and publish diversions.",
      "Coordinate MPP + MBKS + DBKU — treat the basin as one system.",
    ],
  };

  return {
    status: infobanjir?.status || "reference",
    updatedAt: now.toISOString(),
    score: Math.min(100, Math.round(score)),
    band,
    verb: meta.verb,
    verbBm: meta.verbBm,
    verbZh: meta.verbZh,
    tone: meta.tone,
    reason: drivers[0] || (scoredStations.length === padawan.length && scoredStations.length > 0
      ? "Recent Padawan gauge readings are below Alert." : "Check Padawan observation coverage."),
    // The client words this one itself, in the reader's language.
    reasonCode: drivers[0]?.startsWith("Main river forecast") ? "model-worst-case" : null,
    drivers: drivers.slice(0, 5),
    checklist: checklists[band],
    worstStation: worst ? {
      id: worst.id, name: worst.name, band: worst.band, level: worst.waterLevelM, council: worst.council,
    } : null,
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
