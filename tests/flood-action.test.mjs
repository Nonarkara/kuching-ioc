import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FLOW, floodActionRule, isLocalFloodNews, summariseDischarge } from "../flood-action.mjs";

const cases = JSON.parse(readFileSync(new URL("./fixtures/flood-false-alarms.json", import.meta.url)));
const replay = (c, change = {}) => floodActionRule({
  infobanjir: { status: "live", stations: structuredClone(change.stations || c.stations) },
  weather: change.weather || c.weather,
  floodForecast: summariseDischarge(change.forecast || c.forecast),
  metWarnings: null, news: { items: change.news || c.news },
}, new Date(c.generatedAt));
const RAISE = /raise valuables/i;

for (const [day, c] of Object.entries(cases)) {
  test(`${day}: a calm basin no longer says "${c.shippedVerb}"`, () => {
    assert.equal(c.shippedVerb, "Get ready", "fixture must be a real false alarm");
    const r = replay(c);
    assert.equal(r.band, "watch");
    assert.ok(!r.checklist.some((x) => RAISE.test(x)));
    assert.ok(summariseDischarge(c.forecast).worstCaseCms > 300, "the extreme run is in the data, and still must not decide");
  });
  test(`${day}: one real gauge at Alert raises the headline; Warning and Danger raise it further`, () => {
    const at = (band) => replay(c, { stations: c.stations.map((s, i) => i ? s : { ...s, band, bandLabel: band }) });
    assert.equal(at("alert").band, "prepare");
    assert.ok(at("alert").checklist.some((x) => RAISE.test(x)));
    assert.equal(at("warning").band, "act");
    assert.equal(at("danger").band, "act");
  });
}

const calm = cases["2026-12-12"];
test("the main forecast and heavy rain can still raise the headline, without telling residents to move belongings", () => {
  const high = replay(calm, { forecast: calm.forecast.map((d, i) => i === 3 ? { ...d, dischargeCms: 480 } : d) });
  const wet = replay(calm, { weather: { status: "live", nextHours: [], daily: { rainTotalMm: 60 } } });
  for (const r of [high, wet]) { assert.equal(r.band, "prepare"); assert.ok(!r.checklist.some((x) => RAISE.test(x))); }
});
test("missing gauges are described as missing, never as below Alert", () => {
  const r = replay(calm, { stations: [], weather: { status: "live", nextHours: [], daily: { rainTotalMm: 60 } } });
  assert.match(r.checklist[0], /0\/0 reporting/);
});
test("peak is the main forecast; the ensemble maximum keeps its own field", () => {
  const s = summariseDischarge(calm.forecast);
  assert.deepEqual([s.todayCms, s.peakCms, s.worstCaseCms], [115.1, 122.9, 301.7]);
  assert.deepEqual(summariseDischarge([]), { todayCms: null, peakCms: null, peakDate: null, peakMeanCms: null, worstCaseCms: null, worstCaseDate: null });
});
test("news elsewhere, or a crowd, is not local flood evidence", () => {
  assert.ok(!isLocalFloodNews("Enam rumah panjang, sekolah dan gereja terjejas akibat banjir di Miri"));
  assert.ok(!isLocalFloodNews("Lebih 30,000 banjiri SKS Serian, bukti pendekatan Kerajaan Sarawak"));
  assert.ok(isLocalFloodNews("Flash floods hit Batu Kawa after heavy rain"));
  assert.ok(isLocalFloodNews("Banjir kilat di Kuching"));
});

// --- Paths an independent review proved could show danger as calm (13 Dec 2026) ---
const JUNE = new Date("2026-06-15T04:00:00Z"); // 12:00 in Kuching, no monsoon floor
const stamp = (minsAgo) => { const d = new Date(JUNE.getTime() + 8 * 36e5 - minsAgo * 6e4).toISOString(); return `${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(0, 4)} ${d.slice(11, 16)}`; };
const gauge = (name, extra = {}) => ({ id: name, name, focus: "padawan", council: "MPP", band: "normal", bandLabel: "Normal", waterLevelM: 1, observedAt: stamp(10), ...extra });
const high = (band, extra = {}) => ({ band, bandLabel: band[0].toUpperCase() + band.slice(1), ...extra });
const basin = () => ["Batu Kitang", "Batu Kawa", "Desa Wira", "Buso"].map((n) => gauge(n));
const june = ({ stations = basin(), rain = 0, hours = [], flood = {}, news = [] } = {}) => floodActionRule({
  infobanjir: { status: "live", stations }, weather: { status: "live", daily: { rainTotalMm: rain }, nextHours: hours.map((precipitationMm) => ({ precipitationMm })) },
  floodForecast: flood, metWarnings: null, news: { items: news } }, JUNE);
const with1 = (i, extra) => basin().map((g, n) => (n === i ? { ...g, ...extra } : g));

test("a quiet June basin reads as fine, and only then", () => {
  const r = june(); assert.equal(r.verb, "Rivers look fine"); assert.equal(r.score, 0);
  assert.notEqual(june({ stations: with1(2, { waterLevelM: null }) }).band, "normal");
  assert.notEqual(floodActionRule({ infobanjir: null, weather: null, floodForecast: null }, JUNE).band, "normal");
});
test("any Padawan gauge counts, not only the first, and the verb follows", () => {
  const r = june({ stations: with1(3, high("danger")) });
  assert.equal(r.verb, "Act now"); assert.match(r.reason, /^Buso at Danger/); assert.equal(r.worstStation.name, "Buso");
  assert.doesNotMatch(r.checklist.join(" "), /Close flooded road/);
  const p = june({ stations: with1(3, high("alert")) });
  assert.equal(p.verb, "Get ready"); assert.match(p.checklist[0], /near Buso/); assert.doesNotMatch(p.checklist[0], /Desa Wira/);
});
test("a high reading that stops updating holds Get ready, says so, and expires after a day", () => {
  const r = june({ stations: with1(0, high("danger", { observedAt: stamp(121) })) });
  assert.equal(r.verb, "Get ready"); assert.match(r.reason, /Batu Kitang was last read at Danger/);
  assert.equal(june({ stations: with1(0, high("danger", { observedAt: stamp(25 * 60) })) }).band, "watch");
});
test("a city gauge is named and watched; Danger asks Padawan to prepare", () => {
  const metro = (band) => june({ stations: [...basin(), gauge("Kuala Maong", { focus: "metro", council: "MBKS", basin: "Sungai Sarawak", ...high(band) })] });
  assert.equal(metro("alert").band, "watch"); assert.match(metro("alert").reason, /Kuala Maong \(MBKS\) at Alert/);
  assert.equal(metro("warning").band, "watch"); assert.equal(metro("danger").band, "prepare");
  assert.match(metro("danger").checklist[0], /No recent Padawan reading/);
});
test("rain counts from the day, the next six hours or the gauges, at 50 mm and not 49", () => {
  assert.equal(june({ rain: 50 }).band, "prepare"); assert.equal(june({ rain: 49 }).band, "watch"); assert.equal(june({ rain: 24 }).band, "normal");
  assert.equal(june({ rain: 3, hours: [15, 15, 15, 15, 10, 10] }).band, "prepare"); assert.equal(june({ hours: [15] }).band, "watch");
  const wet = june({ rain: 2, stations: with1(1, { rainfallTodayMm: 90, rainfallObserved: true, waterLevelM: null }) });
  assert.equal(wet.band, "prepare"); assert.match(wet.reason, /90 mm of rain recorded today at Batu Kawa/);
});
test("river model: only a one-in-a-hundred flow prepares; a missing main forecast is not calm", () => {
  assert.deepEqual({ ...FLOW }, { high: 270, rare: 480 });
  const f = (flood) => june({ flood });
  assert.equal(f({ peakCms: 480, peakDate: "2026-06-18" }).band, "prepare"); assert.match(f({ peakCms: 480, peakDate: "2026-06-18" }).reason, /18\/6/);
  assert.equal(f({ peakCms: 479, todayCms: 100, worstCaseCms: 479 }).band, "normal"); // flows like this happen every wet season
  assert.equal(f({ todayCms: 270, peakCms: 300 }).band, "watch"); assert.equal(f({ todayCms: 269, peakCms: 300 }).band, "normal");
  assert.equal(f({ peakCms: 190, peakMeanCms: 480, worstCaseCms: 900 }).band, "prepare");
  const wet = f({ peakCms: 190, peakMeanCms: 180, worstCaseCms: 900 }); assert.equal(wet.band, "watch"); assert.equal(wet.reasonCode, "model-worst-case");
  const lost = f({ peakCms: null, worstCaseCms: 500 });
  assert.equal(lost.band, "prepare"); assert.doesNotMatch(lost.reason, /null|undefined|at 0/);
});
test("the reason shown is the signal that decided", () => {
  const r = june({ rain: 30, flood: { peakCms: 490, peakDate: "2026-06-18" } });
  assert.equal(r.band, "prepare"); assert.match(r.reason, /^River forecast peaks at 490/);
});
test("local flood news in the words papers use", () => {
  for (const t of ["Floodwaters rise in Kuching, families moved", "Kuching: 50 evacuated as river overflows", "古晋洪水", "古晋水患", "Kota Sentosa flooded", "Buso flooded", "Dua PPS dibuka di Padawan"]) assert.ok(isLocalFloodNews(t), t);
  assert.ok(!isLocalFloodNews("Kuching PPS exam results"));
});

const server = readFileSync(new URL("../server.mjs", import.meta.url), "utf8");
test("gauge rainfall is parsed, and a missing forecast stays missing", () => {
  const cms = new Function("round", `return ${server.match(/const cms = (\(v\) => .*?);\n/)[1]}`)((v) => Math.round(v * 10) / 10);
  assert.equal(cms(null), null); assert.equal(cms(undefined), null); assert.equal(cms(0), 0); assert.equal(cms(12.34), 12.3);
});

// Run the real headline code: ageing data may add a chip, never soften the verb.
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
function headline(fa, { uncertain = false, weatherUnknown = false, haze = null, bulletins = 0, lang = "en", high = [], items = [{ heading: "ROUGH SEAS", validTo: "2026-12-23T23:59:59+08:00" }] } = {}) {
  const src = ["function floodCardVerb(payload) {", "function floodActionVerb(payload) {", "function observedText(value) {", "function humanDates(text) {", "function leadBulletin(items) {", "function metReason(item) {", "function renderVerdict(payload) {"]
    .map((head) => { const start = app.indexOf(head); return app.slice(start, app.indexOf("\n}\n", start) + 2); }).join("\n");
  const el = { dataset: {}, innerHTML: "", querySelector: () => null };
  const env = { $: () => el, state: { lang, scope: "padawan" }, dataHealth: () => ({ uncertain, count: 3, total: 4, highest: "normal" }),
    warningHealth: () => ({ uncertain: weatherUnknown, activeCount: bulletins, items }), healthModule: { recentRiverReadings: () => high, malaysiaTime: Date.parse }, hazeState: () => haze, hazeAdvice: () => ({ label: "Unhealthy", council: ["First step.", "Second step."] }),
    boardText: (en) => en, floodActionText: (fa) => fa, escapeHtml: String, t: String, safeUrl: String, metSummary: () => "", metBulletinUrl: () => "https://met", metBulletinLabel: () => "", riverOutlookText: () => "", compactNrebObservation: String };
  new Function(...Object.keys(env), `${src}; return renderVerdict;`)(...Object.values(env))({ floodAction: fa, infobanjir: {} });
  headline.repeats = el.dataset.repeats; headline.html = el.innerHTML;
  return /class="verdict-verb"[^>]*>([^<]*)/.exec(el.innerHTML)[1];
}
test("the header steps aside only when the flood tile says the same thing", () => {
  headline({ band: "prepare", verb: "Get ready" }); assert.equal(headline.repeats, "true");
  headline({ band: "watch", verb: "Keep watching", reason: "Northeast monsoon season" }, { uncertain: true }); assert.equal(headline.repeats, "true");
  assert.match(headline.html, /verdict-reason" data-rank="2">Verify river conditions/); // the readings, not the season
  headline({ band: "watch", verb: "Keep watching" }, { haze: { tier: "official", api: 180, station: "Kuching", source: "NREB", band: { level: 3 } } }); assert.equal(headline.repeats, "false");
  assert.match(headline.html, /data-rank="3">▸ First step\.</); // one step, not the whole list
  headline({ band: "normal", verb: "Rivers look fine" }, { bulletins: 1 });
  assert.match(headline.html, /data-rank="2">Rough seas · until 23 Dec, 23:59</); // names the warning, not a count
  headline({ band: "normal", verb: "Rivers look fine" }, { bulletins: 2, items: [{ heading: "TROPICAL CYCLONE ADVISORY" }, { heading: "CONTINUOUS RAIN WARNING (RED) FOR KUCHING, SARAWAK" }] });
  assert.match(headline.html, /Continuous rain warning \(red\) for Kuching, Sarawak</); // the local red one leads
  headline({ band: "watch", verb: "Keep watching", reason: "Seen (31/02) and 99-99-2026 10:00" }); assert.match(headline.html, /Seen \(31\/02\) and 99-99-2026 10:00/); // no invented dates
  const river = [{ name: "Maong Tengah", band: "alert", waterLevelM: 3.1 }];
  headline({ band: "normal", verb: "Rivers look fine" }, { bulletins: 1, high: river }); assert.match(headline.html, /data-tone="alert">Maong Tengah · gaugeAlert 3\.1 m</); // never lost behind a bulletin
  headline({ band: "normal", verb: "Rivers look fine" }, { bulletins: 1 });
  assert.match(headline.html, /<a class="verdict-first" data-rank="3" href="https:\/\/met"/);
});
test("Act now and Get ready survive ageing gauges and an unverified bulletin", () => {
  for (const [band, verb] of [["act", "Act now"], ["prepare", "Get ready"]])
    for (const state of [{}, { uncertain: true }, { weatherUnknown: true }, { uncertain: true, weatherUnknown: true }]) assert.equal(headline({ band, verb }, state), verb);
  assert.equal(headline({ band: "watch", verb: "Keep watching" }, { uncertain: true }), "Verify river readings");
});
test("a quiet basin in the monsoon months still says Keep watching", () => {
  const dec = new Date("2026-12-15T04:00:00Z");
  const stations = basin().map((g) => ({ ...g, observedAt: "15-12-2026 11:50" }));
  const r = floodActionRule({ infobanjir: { status: "live", stations }, weather: null, floodForecast: null }, dec);
  assert.equal(r.verb, "Keep watching"); assert.match(r.reason, /monsoon/);
});

test("every line people act on exists in all three languages, with the same numbers", () => {
  const digits = (t) => (t.match(/\d+(?:\.\d+)?/g) || []).filter((n) => n !== "6").sort().join();
  const states = [june(), june({ rain: 30 }), june({ rain: 60 }), june({ hours: [20] }), june({ stations: with1(0, high("danger")) }), june({ stations: with1(0, high("danger", { observedAt: stamp(150) })) }),
    june({ stations: [...basin(), gauge("Kuala Maong", { focus: "metro", council: "MBKS", basin: "Sungai Sarawak", ...high("warning") })] }), june({ flood: { peakCms: 490, peakDate: "2026-06-18" } }),
    june({ flood: { peakCms: 190, peakMeanCms: 500 } }), june({ flood: { peakCms: null, worstCaseCms: 500 } }), june({ flood: { todayCms: 280, peakCms: 290 } }), june({ flood: { peakCms: 190, worstCaseCms: 900 } }), june({ stations: with1(0, high("danger", { observedAt: null })) }), june({ stations: with1(0, { waterLevelM: null, band: "reference", suspectLevelM: 99.99 }) }), replay(calm)];
  for (const r of states) for (const lang of ["ms", "zh"]) {
    const x = r.i18n[lang];
    assert.equal(x.checklist.length, r.checklist.length); assert.equal(x.drivers.length, r.drivers.length);
    for (const [en, other] of [[r.reason, x.reason], ...r.drivers.map((d, i) => [d, x.drivers[i]]), ...r.checklist.map((d, i) => [d, x.checklist[i]])]) {
      assert.equal(typeof other, "string", `${lang} missing for: ${en}`); assert.notEqual(other, en); assert.doesNotMatch(other, /undefined|null/);
      if (lang === "ms" || !/6 /.test(en)) assert.equal(digits(other), digits(en), `${en} | ${other}`);
    }
  }
});

test("nothing on the top bar outranks Act now, in any language", () => {
  const haze = { tier: "official", api: 180, station: "Kuching", source: "NREB", band: { level: 3 } };
  const fa = { band: "act", verb: "Act now", verbBm: "Bertindak sekarang", verbZh: "立即行动" };
  for (const [lang, verb] of [["en", "Act now"], ["ms", "Bertindak sekarang"], ["zh", "立即行动"]])
    for (const st of [{}, { haze }, { bulletins: 2 }, { uncertain: true, haze, weatherUnknown: true }]) assert.equal(headline(fa, { lang, ...st }), verb);
});
test("each band keeps its own verb in each language", () => {
  const verbs = (r) => [r.verb, r.verbBm, r.verbZh];
  assert.deepEqual(verbs(june()), ["Rivers look fine", "Sungai tenang", "河况平稳"]);
  assert.deepEqual(verbs(june({ rain: 30 })), ["Keep watching", "Terus pantau", "继续留意"]);
  assert.deepEqual(verbs(june({ rain: 60 })), ["Get ready", "Bersedia", "做好准备"]);
  assert.deepEqual(verbs(june({ stations: with1(1, high("warning")) })), ["Act now", "Bertindak sekarang", "立即行动"]);
  assert.ok(june({ stations: with1(1, high("danger")) }).score > june({ stations: with1(1, high("warning")) }).score);
});
test("a high reading with no time, or a time ahead of ours, still holds Get ready", () => {
  for (const observedAt of [null, stamp(-6), stamp(-300)]) {
    const r = june({ stations: with1(0, high("danger", { observedAt, waterLevelM: 5.4 })) });
    assert.equal(r.verb, "Get ready"); assert.match(r.reason, /time cannot be confirmed/); assert.match(r.checklist[0], /Check Batu Kitang on site/);
  }
});
test("a lost reading asks for a check, not for residents to move belongings", () => {
  const r = june({ stations: with1(0, high("alert", { observedAt: stamp(23 * 60) })) });
  assert.equal(r.verb, "Get ready"); assert.ok(!r.checklist.some((x) => RAISE.test(x)));
});
test("last night's storm counts until noon", () => {
  const at = (iso) => floodActionRule({ infobanjir: { status: "live", stations: basin().map((g) => ({
    ...g, rainfallModel: { provider: "Open-Meteo", fetchedAt: iso.utc, yesterday: { date: "2026-06-14", mm: 120 } },
    rainfallTodayMm: 0, observedAt: iso.local,
  })) }, weather: null, floodForecast: null }, new Date(iso.utc));
  assert.equal(at({ utc: "2026-06-14T16:30:00Z", local: "15-06-2026 00:25" }).verb, "Get ready");
  assert.equal(at({ utc: "2026-06-15T05:00:00Z", local: "15-06-2026 12:55" }).verb, "Rivers look fine");
});

test("an older gauge neither confirms nor vetoes a dated station model", () => {
  const now = new Date("2026-06-15T01:00:00Z");
  const run = (rainfallModel, observedAt = "10-06-2026 09:00") => floodActionRule({
    infobanjir: { status: "live", stations: [gauge("Batu Kawa", {
      observedAt, rainfallModel, rainfallTodayMm: 0, rainfallObserved: true, rainfallPastMm: 60,
    })] },
  }, now);
  const valid = { provider: "Open-Meteo", fetchedAt: "2026-06-15T00:50:00Z", yesterday: { date: "2026-06-14", mm: 60 } };
  assert.equal(run(null).verb, "Keep watching", "legacy undated model total must not escalate");
  assert.match(run(valid).reason, /Open-Meteo estimates 60 mm near Batu Kawa on 2026-06-14/);
  assert.equal(run({ ...valid, fetchedAt: "2026-06-14T17:00:00Z" }, "15-06-2026 08:55").verb, "Rivers look fine");
  assert.equal(run({ ...valid, yesterday: { date: "2026-06-13", mm: 60 } }).verb, "Keep watching");
});
test("an iHYDRO counter from before midnight does not become today's measured rain", () => {
  const now = new Date("2026-06-14T16:10:00Z");
  const run = observedAt => floodActionRule({
    infobanjir: { status: "live", stations: [gauge("Batu Kawa", { observedAt, rainfallObserved: true, rainfallTodayMm: 60 })] },
  }, now);
  assert.equal(run("14-06-2026 23:55").verb, "Rivers look fine");
  assert.match(run("15-06-2026 00:05").reason, /60 mm of rain recorded today at Batu Kawa/);
});
test("other river systems and street sensors do not speak for Padawan", () => {
  for (const x of [{ name: "Serian", basin: "Batang Sadong" }, { name: "Rampangi", basin: "Sungai Santubong" }, { name: "IG General Hospital", basin: "Sungai Sarawak" }])
    assert.equal(june({ stations: [...basin(), gauge(x.name, { focus: "metro", ...high("danger"), ...x })] }).verb, "Rivers look fine", x.name);
});
test("the cross-check line reports the same highest river as the headline", () => {
  assert.equal(june({ stations: [...basin(), gauge("Kuala Maong", { focus: "metro", basin: "Sungai Sarawak", ...high("danger") })] }).realityCheck.measuredBand, "danger");
});
test("words that merely look like flood news are not", () => {
  for (const t of ["Penduduk adu bau busuk selepas banjir di Sibu", "Perancangan matang hadapi banjir di Miri", "Kuching fire: 20 evacuated from shophouse"]) assert.ok(!isLocalFloodNews(t), t);
  for (const t of ["Flash flood hits Jalan Song and Tabuan Jaya", "Banjir di Bau, jalan ditutup"]) assert.ok(isLocalFloodNews(t), t);
});
