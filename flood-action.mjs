// The flood headline rule and the river-model summary it reads. Pure: no network,
// no clock except the argument, so a past payload can be replayed in a test.
import { observationHealth, recentRiverReadings, warningHealth } from "./public/data-health.js";
import { malaysiaTime } from "./public/met-weather.js";
import { kuchingDate, stationModelRain } from "./public/station-rain.js";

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
const FLOOD_WORD = /\b(flood\w*|banjir|inundat\w*|overflow\w*|relief cent(?:re|er)s?|water levels?|paras air)\b|洪水|水患|水灾|淹水/i;
const PPS_OPEN = /\bPPS\b.*\b(opened|open|dibuka|mangsa)\b/;
// "bau" also means smell and "matang" mature, so those two count only as names.
const LOCAL_NAME = /\b(Bau|Matang|BAU|MATANG)\b/;
const LOCAL_PLACE = /\b(kuching|padawan|siburan|batu kawah?|batu kitang|maong|penrissen|petra jaya|jalan song|tabuan|stutong|pending|siniawan|satok|stapok|stampin|mambong|desa wira|kota sentosa|kampung git|buso|bengoh|semeba|telaga air)\b|古晋|巴达旺|石隆门/i;
export function isLocalFloodNews(text) { return (FLOOD_WORD.test(text) || PPS_OPEN.test(text)) && (LOCAL_PLACE.test(text) || LOCAL_NAME.test(text)); }

function floodActionBand(score) {
  if (score >= FLOOD_ACTION_BANDS.act.scoreMin) return "act";
  if (score >= FLOOD_ACTION_BANDS.prepare.scoreMin) return "prepare";
  if (score >= FLOOD_ACTION_BANDS.watch.scoreMin) return "watch";
  return "normal";
}

/** m³/s at the Kuching reach: 90th and 99th percentile of the model record. */
export const FLOW = Object.freeze({ high: 270, rare: 480 });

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
  // Every line exists in English, Bahasa Malaysia and Chinese, built from the same numbers.
  const add = (points, text, ms, zh, code = null) => signals.push({ points, text, ms, zh, code });
  const MS = { alert: "Waspada", warning: "Amaran", danger: "Bahaya" }, ZH = { alert: "警戒", warning: "警告", danger: "危险" };
  const dayMonth = (iso) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso || ""); return m ? ` (${Number(m[2])}/${Number(m[1])})` : ""; };

  // Padawan rivers. An observed river at Alert is "Get ready" by itself.
  const worst = highest(scoredStations);
  const elevated = scoredStations.filter((s) => s.band !== "normal");
  if (elevated.length) add({ alert: 50, warning: 70, danger: 95 }[worst.band], `${worst.name} at ${worst.bandLabel} (${worst.waterLevelM} m)`,
    `${worst.name} pada tahap ${MS[worst.band]} (${worst.waterLevelM} m)`, `${worst.name}达到${ZH[worst.band]}水位（${worst.waterLevelM} 米）`);

  // A high reading that stopped updating is not an all-clear: hold "Get ready" for a day.
  // The same goes for one whose time is missing or ahead of our clock.
  const lostHigh = padawan.filter((s) => {
    const { ageMinutes, status } = observationHealth(s, at);
    return order.indexOf(s.band) > 0 && (status === "unknown" || status === "future" || (ageMinutes > 120 && ageMinutes <= 24 * 60));
  });
  const lost = highest(lostHigh);
  const lostTimeOdd = lost && ["unknown", "future"].includes(observationHealth(lost, at).status);
  if (lostTimeOdd) add(50, `${lost.name} reads ${lost.bandLabel} (${lost.waterLevelM} m) but its time cannot be confirmed`,
    `${lost.name} menunjukkan ${MS[lost.band]} (${lost.waterLevelM} m) tetapi masanya tidak dapat disahkan`, `${lost.name}读数为${ZH[lost.band]}（${lost.waterLevelM} 米），但时间无法确认`);
  else if (lost) add(50, `${lost.name} was last read at ${lost.bandLabel} (${lost.observedAt}). No newer reading has arrived`,
    `${lost.name} kali terakhir dibaca pada tahap ${MS[lost.band]} (${lost.observedAt}). Tiada bacaan baharu diterima`, `${lost.name}最后一次读数为${ZH[lost.band]}（${lost.observedAt}），此后没有新读数`);

  const faulty = padawan.filter((s) => Number.isFinite(s.suspectLevelM))[0];
  if (faulty) add(25, `${faulty.name} sent an impossible reading (${faulty.suspectLevelM} m). Check it on site`,
    `${faulty.name} menghantar bacaan mustahil (${faulty.suspectLevelM} m). Periksa di tapak`, `${faulty.name}传回不可能的读数（${faulty.suspectLevelM} 米），请到现场核查`);

  // Other gauges on the same river system are named and watched; only Danger asks
  // Padawan to prepare. Coastal and Sadong/Samarahan gauges say nothing about this
  // basin, and the knee-high "IG" street sensors are not rivers.
  const metro = highest(metroStations.filter((s) => s.band !== "normal" && /sarawak|maong/i.test(s.basin || "") && !/^IG /i.test(s.name)));
  if (metro) add({ alert: 25, warning: 35, danger: 50 }[metro.band], `${metro.name} (${metro.council || "city"}) at ${metro.bandLabel} (${metro.waterLevelM} m)`,
    `${metro.name} (${metro.council || "bandar"}) pada tahap ${MS[metro.band]} (${metro.waterLevelM} m)`, `${metro.name}（${metro.council || "市区"}）达到${ZH[metro.band]}水位（${metro.waterLevelM} 米）`);

  // Rain: the wettest of the day's forecast, the next six hours, and the gauges.
  const liveWeather = weather?.status === "live";
  const rainDay = liveWeather ? weather.daily?.rainTotalMm ?? null : null;
  const rain6h = liveWeather && Array.isArray(weather.nextHours)
    ? round(weather.nextHours.reduce((sum, hour) => sum + (hour.precipitationMm || 0), 0), 1) : null;
  const wetGauge = padawan.filter((s) => s.rainfallObserved === true && !observationHealth(s, at).uncertain
    && kuchingDate(malaysiaTime(s.observedAt)) === kuchingDate(at) && s.rainfallTodayMm > 0 && s.rainfallTodayMm < 800)
    .reduce((acc, s) => (!acc || s.rainfallTodayMm > acc.rainfallTodayMm ? s : acc), null);
  const highestModelRain = (day) => padawan.reduce((best, station) => {
    const record = stationModelRain(station, day, at);
    if (!record || record.mm <= 0 || (best && best.mm >= record.mm)) return best;
    return { ...record, stationName: station.name };
  }, null);
  // Gauge counters reset at midnight. Before noon consider the dated
  // previous-day model estimate independently of the station's reading.
  const localHour = (now.getUTCHours() + 8) % 24;
  const wetNight = localHour < 12 ? highestModelRain("yesterday") : null;
  const wetToday = highestModelRain("today");
  const rain = [
    [wetNight?.mm ?? null, (mm) => [`Open-Meteo estimates ${mm} mm near ${wetNight.stationName} on ${wetNight.date}`, `Open-Meteo menganggarkan ${mm} mm berhampiran ${wetNight.stationName} pada ${wetNight.date}`, `Open-Meteo 估计 ${wetNight.stationName} 附近于 ${wetNight.date} 降雨 ${mm} 毫米`]],
    [rainDay, (mm) => [`Rain forecast ${mm} mm today`, `Ramalan hujan ${mm} mm hari ini`, `今日预计降雨 ${mm} 毫米`]],
    [rain6h, (mm) => [`Rain forecast ${mm} mm in the next 6 hours`, `Ramalan hujan ${mm} mm dalam 6 jam`, `未来6小时预计降雨 ${mm} 毫米`]],
    [wetGauge?.rainfallTodayMm ?? null, (mm) => [`${mm} mm of rain recorded today at ${wetGauge.name}`, `Hujan ${mm} mm direkodkan hari ini di ${wetGauge.name}`, `${wetGauge.name}今日录得降雨 ${mm} 毫米`]],
    [wetToday?.mm ?? null, (mm) => [`Open-Meteo forecasts ${mm} mm near ${wetToday.stationName} on ${wetToday.date}`, `Open-Meteo meramalkan ${mm} mm berhampiran ${wetToday.stationName} pada ${wetToday.date}`, `Open-Meteo 预报 ${wetToday.stationName} 附近于 ${wetToday.date} 降雨 ${mm} 毫米`]],
  ].filter(([mm]) => mm != null).sort((x, y) => y[0] - x[0])[0];
  if (rain && rain[0] >= 50) add(55, ...rain[1](round(rain[0])));
  else if (rain6h != null && rain6h >= 15) add(35, `Rain forecast ${rain6h} mm in the next 6 hours`, `Ramalan hujan ${rain6h} mm dalam 6 jam`, `未来6小时预计降雨 ${rain6h} 毫米`);
  else if (rain && rain[0] >= 25) add(30, ...rain[1](round(rain[0])));

  // River model. peakCms is the main forecast and peakMeanCms the ensemble average;
  // either may ask people to prepare. worstCaseCms is one ensemble member and may
  // only keep the board watching, unless the main forecast itself is missing.
  // The marks come from the model's own record for this reach, 2022 to 2026 (1,807
  // days): 270 is passed on one day in ten, 480 on one in a hundred. An earlier mark
  // of 250 was passed on 240 days. No agency threshold is published.
  const { peakCms: peak, peakDate, peakMeanCms: mean, todayCms: todayQ, worstCaseCms: worstCase } = floodForecast || {};
  if (peak >= FLOW.rare) add(50, `River forecast peaks at ${peak} m³/s${dayMonth(peakDate)}`, `Ramalan sungai memuncak pada ${peak} m³/s${dayMonth(peakDate)}`, `河流预测峰值 ${peak} m³/s${dayMonth(peakDate)}`);
  else if (mean >= FLOW.rare) add(50, `Average of the river model runs peaks at ${mean} m³/s`, `Purata larian model sungai memuncak pada ${mean} m³/s`, `河流模型各次模拟平均峰值 ${mean} m³/s`);
  else if (peak == null && worstCase >= FLOW.rare) add(50, `Main river forecast is missing. The wettest model run reaches ${worstCase} m³/s`, `Ramalan utama sungai tiada. Larian model paling basah mencecah ${worstCase} m³/s`, `主要河流预测缺失。最湿的单次模拟达 ${worstCase} m³/s`);
  else if (todayQ >= FLOW.high) add(35, `River model flow ${todayQ} m³/s today`, `Aliran model sungai ${todayQ} m³/s hari ini`, `今日河流模型流量 ${todayQ} m³/s`);
  else if (worstCase >= FLOW.rare) add(25, `Main river forecast peaks at ${peak} m³/s. The wettest model run reaches ${worstCase} m³/s`, `Ramalan utama sungai memuncak pada ${peak} m³/s. Larian model paling basah mencecah ${worstCase} m³/s`, `主要河流预测峰值 ${peak} m³/s。最湿的单次模拟达 ${worstCase} m³/s`, "model-worst-case");

  // Northeast monsoon floor (Nov–Feb) — never imply the season is "over".
  const month = now.getUTCMonth() + 1;
  if (month >= 11 || month <= 2) add(20, "Northeast monsoon season", "Musim monsun timur laut", "东北季候风季节");
  // Missing gauges can never read as "Rivers look fine".
  if (!scoredStations.length || scoredStations.length < padawan.length) add(20, `Recent readings from ${scoredStations.length} of ${padawan.length} Padawan gauges`, `Bacaan terkini daripada ${scoredStations.length} daripada ${padawan.length} tolok Padawan`, `巴达旺 ${padawan.length} 个监测站中有 ${scoredStations.length} 个有近期读数`);
  // Bulletin text matches supply regional context and carry no score.
  if (warningHealth(metWarnings, at).state === "active") add(0, "Check MET Malaysia bulletins for affected areas and times", "Semak buletin MET Malaysia untuk kawasan dan masa terjejas", "请查看马来西亚气象局公告中的受影响地区和时间");

  signals.sort((x, y) => y.points - x.points);
  const score = signals[0]?.points ?? 0;
  const drivers = signals.map((x) => x.text);
  // Only a fresh high reading asks people to move things; a lost one asks for a check.
  const near = elevated.map((s) => s.name).slice(0, 3).join(", ");

  const band = floodActionBand(score);
  const meta = FLOOD_ACTION_BANDS[band];
  const floodNews = (news?.items || []).filter((n) =>
    isLocalFloodNews(`${n.title || ""} ${n.summary || ""}`),
  ).slice(0, 4);

  let reality = "CALM";
  const measuredBand = highest([worst, lost, metro].filter(Boolean))?.band || "reference";
  if (!scoredStations.length || scoredStations.length < padawan.length) reality = "VERIFY GAUGES";
  else if (floodNews.length > 0) reality = "CROSS-CHECK";
  else if (measuredBand !== "normal") reality = "ELEVATED GAUGE";

  // Said only when gauges are missing: this text is baked, so a full count goes stale.
  const short = !scoredStations.length || scoredStations.length < padawan.length;
  const [repEn, repMs, repZh] = ["reporting", "melapor", "有读数"].map((word) => short ? `${scoredStations.length}/${padawan.length} ${word}` : "");
  const checklists = {
    normal: [
      ["Check the Batu Kitang and Desa Wira gauges and official guidance before choosing action.", "Semak tolok Batu Kitang dan Desa Wira serta panduan rasmi sebelum bertindak.", "采取行动前，请查看 Batu Kitang 和 Desa Wira 监测站及官方指引。"],
      ["Keep drainage crews on routine sweeps along Penrissen and Batu Kawa.", "Kekalkan kru saliran pada rondaan biasa di Penrissen dan Batu Kawa.", "排水队继续在 Penrissen 和 Batu Kawa 沿线例行巡查。"],
    ],
    watch: [
      ["Check the Padawan gauges twice today: Batu Kitang, Batu Kawa, Desa Wira, Siniawan.", "Semak tolok Padawan dua kali hari ini: Batu Kitang, Batu Kawa, Desa Wira, Siniawan.", "今天查看巴达旺监测站两次：Batu Kitang、Batu Kawa、Desa Wira、Siniawan。"],
      ["Place one mobile crew near Penrissen and Kota Padawan for ponding.", "Tempatkan satu kru bergerak berhampiran Penrissen dan Kota Padawan untuk air bertakung.", "在 Penrissen 和 Kota Padawan 附近安排一支机动队处理积水。"],
      ["Tell MBKS the status. Maong backflow crosses the council line.", "Maklumkan status kepada MBKS. Aliran balik Maong merentas sempadan majlis.", "向 MBKS 通报情况。Maong 河倒灌会跨越市议会边界。"],
    ],
    prepare: [
      // Residents are asked to move belongings only near a river observed high.
      near
        ? [`Ask riverside homes near ${near} to raise valuables and electrics.`, `Minta rumah tepi sungai berhampiran ${near} alihkan barang berharga dan elektrik ke tempat tinggi.`, `请 ${near} 附近的河边住户把贵重物品和电器移到高处。`]
        : lost ? [`Check ${lost.name} on site now.`, `Periksa ${lost.name} di tapak sekarang.`, `请立即到现场核查 ${lost.name}。`]
        : [`Check the Padawan gauges every hour. No recent Padawan reading is at Alert${repEn && ` (${repEn})`}.`, `Semak tolok Padawan setiap jam. Tiada bacaan Padawan terkini pada tahap Waspada${repMs && ` (${repMs})`}.`, `每小时查看巴达旺监测站。近期没有读数达到警戒水位${repZh && `（${repZh}）`}。`],
      ["Confirm with JPAM which relief centres are open before directing residents.", "Sahkan dengan JPAM pusat pemindahan yang dibuka sebelum mengarahkan penduduk.", "引导居民前，请向民防部队（JPAM）确认哪些疏散中心已开放。"],
      ["Clear critical drains: Penrissen, Batu Kawa, Sungai Maong junctions.", "Bersihkan parit kritikal: simpang Penrissen, Batu Kawa, Sungai Maong.", "清理重点排水沟：Penrissen、Batu Kawa、Sungai Maong 路口。"],
      ["Brief the councillors of flood-prone wards.", "Taklimatkan ahli majlis wad yang mudah banjir.", "向易淹选区的议员通报情况。"],
    ],
    act: [
      ["Follow JPAM and district instructions. This board does not issue evacuation orders.", "Ikut arahan JPAM dan daerah. Papan ini tidak mengeluarkan arahan pemindahan.", "请遵照 JPAM 和县署指示。本看板不发布疏散命令。"],
      ["Open the nearest standby relief centre only when JPAM activates it. Numbers are below.", "Buka pusat pemindahan siap sedia terdekat hanya apabila JPAM mengaktifkannya. Nombor di bawah.", "仅在 JPAM 启动后才开放最近的待命疏散中心。电话见下方。"],
      [`Check the roads near ${near}. Close any that are flooded and publish diversions.`, `Periksa jalan berhampiran ${near}. Tutup yang banjir dan umumkan lencongan.`, `检查 ${near} 附近的道路。封闭被淹路段并公布改道。`],
      ["Coordinate MPP, MBKS and DBKU. The basin is one system.", "Selaraskan MPP, MBKS dan DBKU. Lembangan ini satu sistem.", "协调 MPP、MBKS 和 DBKU。整个流域是一个系统。"],
    ],
  };
  const calm = ["Recent Padawan gauge readings are below Alert.", "Bacaan tolok Padawan terkini di bawah tahap Waspada.", "巴达旺近期水位读数均低于警戒。"];
  const inLanguage = (key, i) => ({
    reason: score > 0 ? signals[0][key] : calm[i],
    drivers: signals.map((x) => x[key]).slice(0, 5),
    checklist: checklists[band].map((line) => line[i]),
  });

  return {
    status: infobanjir?.status || "reference",
    updatedAt: now.toISOString(),
    score,
    band,
    verb: meta.verb,
    verbBm: meta.verbBm,
    verbZh: meta.verbZh,
    tone: meta.tone,
    reason: score > 0 ? drivers[0] : calm[0],
    i18n: { ms: inLanguage("ms", 1), zh: inLanguage("zh", 2) },
    // The client words this one itself, in the reader's language.
    reasonCode: signals[0]?.code ?? null,
    drivers: drivers.slice(0, 5),
    checklist: checklists[band].map((line) => line[0]),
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
