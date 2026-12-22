import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMetWeather, malaysiaTime } from '../public/met-weather.js';
import { observationHealth, dataHealth, warningHealth } from '../public/data-health.js';
import { morningBrief } from '../public/morning-brief.js';
import { readFile } from 'node:fs/promises';
const at = Date.parse('2026-10-11T02:00:00Z');
test('failed and malformed warning feeds never become all clear', () => {
  for (const input of [null, {}, [{valid_from:'broken',valid_to:'broken'}]]) {
    const m = normalizeMetWeather(input, [], at);
    assert.equal(m.status, 'unavailable'); assert.equal(m.activeCount, null);
    assert.equal(warningHealth(m, at).uncertain, true);
  }
  assert.equal(normalizeMetWeather([], null, at).status, 'clear');
});
test('MET official fields select earliest current Kuching day and Malay rain', () => {
  const f = date => ({location:{location_name:'Kuching'},date,summary_forecast:'Ribut petir di beberapa tempat'});
  const result = normalizeMetWeather([], [f('2026-10-17'),f('2026-10-11'),f('2026-10-10')], at);
  assert.equal(result.forecast.date, '2026-10-11');
  assert.equal(result.forecast.hasRain, true); assert.equal(result.forecast.language,'ms');
  assert.equal(normalizeMetWeather([], [{...f('2026-10-11'),summary_forecast:'Tiada hujan'}], at).forecast.hasRain,false);
});
test('MET validity is evaluated against MYT each time a snapshot is read', () => {
  const upcoming = {valid_from:'2026-10-11T10:15:00',valid_to:'2026-10-11T10:45:00',text_en:'Kuching'};
  const unrelated = {...upcoming,text_en:'Kedah'};
  const met = normalizeMetWeather([upcoming, unrelated], [], at);
  assert.equal(warningHealth(met, at).state, 'clear');
  const active = warningHealth(met, at + 30 * 60000);
  assert.equal(active.state, 'active');
  assert.equal(active.scope, 'regional-text');
  assert.equal(active.activeCount, 1);
  assert.equal(warningHealth(met, at + 45 * 60000 + 1000).state, 'clear');
  assert.equal(warningHealth(met, at + 121 * 60000).state, 'stale');
});
test('a warning in force is shown even when another row cannot be read', () => {
  const starts = '2026-10-11T09:00:00', ends = '2026-10-11T11:00:00';
  const relevant = {valid_from:starts,valid_to:ends,text_en:'Kuching'};
  const broken = {...relevant,valid_from:ends,valid_to:starts};
  const m = normalizeMetWeather([relevant, broken], [], at);
  const shown = warningHealth(m, at);
  assert.equal(shown.state, 'active'); assert.equal(shown.activeCount, 1); assert.equal(shown.incomplete, true);
  const cut = warningHealth({ ...m, status:'live', activeCount:9, bulletins:undefined }, at);
  assert.equal(cut.state, 'active'); assert.equal(cut.incomplete, true);
  // Nothing readable in force and a broken row: that is "unverified", never "clear".
  const none = warningHealth(normalizeMetWeather([broken], [], at), at);
  assert.equal(none.uncertain, true); assert.equal(none.activeCount, null);
  assert.equal(warningHealth({ ...m, status:'offline' }, at).state, 'offline');
  assert.equal(malaysiaTime('2026-02-30T10:00:00'), NaN);
  assert.equal(malaysiaTime('2026-10-12T00:05:00'), Date.parse('2026-10-11T16:05:00Z'));
});
test('timezone-less warnings and iHYDRO times use Malaysia UTC+8', () => {
  assert.equal(malaysiaTime('11-10-2026 10:00'), at);
  assert.equal(malaysiaTime('2026-10-11T10:00:00'), at);
  const w = {valid_from:'2026-10-11T09:00:00',valid_to:'2026-10-11T11:00:00',text_en:'Kuching'};
  assert.equal(normalizeMetWeather([w],[],at).activeCount,1);
  const partial = normalizeMetWeather([w,{valid_from:null,valid_to:null,heading_en:'Unknown validity'}],[],at);
  assert.equal(partial.status,'partial'); assert.equal(partial.activeCount,1);
  assert.equal(partial.undatedItems.length,1); assert.equal(warningHealth(partial,at).incomplete,true);
});
test("MET's undated \"No Advisory\" row does not mask real warnings or a clear sky", () => {
  // The exact row MET serves whenever there is no cyclone.
  const quiet = {valid_from:null,valid_to:null,heading_en:'No Advisory',text_en:'No tropical cyclone within the Malaysian area.'};
  const storm = {valid_from:'2026-10-11T09:00:00',valid_to:'2026-10-11T11:00:00',text_en:'Thunderstorms over Kuching'};
  const both = warningHealth(normalizeMetWeather([quiet,storm],[],at),at);
  assert.deepEqual([both.state,both.activeCount,both.incomplete],['active',1,false]);
  assert.equal(warningHealth(normalizeMetWeather([quiet],[],at),at).state,'clear');
  // A real undated advisory still counts as unread.
  assert.equal(warningHealth(normalizeMetWeather([{...quiet,heading_en:'Tropical Storm Advisory'}],[],at),at).uncertain,true);
});
test('new payload cannot hide old, missing or future station observations', () => {
  for (const observedAt of ['11-10-2026 07:00',null,'11-10-2026 12:00']) {
    assert.equal(observationHealth({observedAt},at).uncertain,true);
    assert.equal(dataHealth({generatedAt:new Date(at).toISOString(),infobanjir:{stations:[
      {focus:'padawan',observedAt,waterLevelM:0,band:'normal'}]}},'padawan',at).uncertain,true);
  }
  assert.equal(observationHealth({observedAt:'11-10-2026 09:45'},at).status,'recent');
});
test('three translated actions expose uncertainty and keep absent values unknown', () => {
  for (const lang of ['en','ms','zh']) {
    const b = morningBrief({metrics:[],forecast:{status:'stale'}},lang,'padawan',at);
    assert.equal(b.now.length,3); assert.equal(b.next.length,2); assert.equal(b.blind.length,2); // no "0 readings to check" line
    assert.ok(b.now.every(v=>v.length>15)); assert.doesNotMatch(b.next.join(' '),/0 mm|0毫米/);
  }
  assert.match(morningBrief({},'en','padawan',at).now[1],/unavailable/);
});
test('actual MET adapter preserves failure and passes documented query to normalizer', async () => {
  const source = await readFile(new URL('../server.mjs',import.meta.url),'utf8');
  const block = source.slice(source.indexOf('async function loadMetWarnings()'),source.indexOf('async function loadFloodForecast()'));
  const urls = [];
  const load = new Function('cached','fetchJson','normalizeMetWeather',
    block + ';return loadMetWarnings;')((_key,_ttl,fn)=>fn(),url=>{
      urls.push(url);
      return url.includes('/warning') ? Promise.reject(new Error('fixture outage')) : Promise.resolve([]);
    },normalizeMetWeather);
  assert.equal((await load()).status,'unavailable');
  assert.ok(urls.some(url=>url.includes('contains=Kuching@location__location_name')));
});
test('a high river leads the brief even when another gauge is silent', () => {
  const g = (band, waterLevelM) => ({ focus: 'padawan', band, waterLevelM, observedAt: '11-10-2026 09:55' });
  const p = { generatedAt: new Date(at).toISOString(), infobanjir: { status: 'live', stations: [g('danger', 5.4), g('reference', null)] } };
  assert.equal(dataHealth(p, 'padawan', at).uncertain, true);
  assert.match(morningBrief(p, 'en', 'padawan', at).now[0], /^Review elevated gauges/);
});
