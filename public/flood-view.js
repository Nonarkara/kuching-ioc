// The "Flood what-if" panel: choose the weather, watch where water gathers, on the 2D map or in 3D.
// It is a scenario. It never touches the board's flood verdict.
const version = new URL(import.meta.url).searchParams.get('v') || '';

// Places to watch. The first six are places reported flooded on 1–2 January 2026 (Bernama, The Star)
// or listed in this board's flood zones; coordinates are OpenStreetMap or the DID gauge there.
export const COPY_KEYS = () => Object.fromEntries(Object.entries(COPY).map(([lang, words]) => [lang, Object.keys(words).sort()]));

export const PLACES = [
  { name: 'Batu Kawa', lon: 110.2686, lat: 1.5112 },
  { name: 'Stapok', lon: 110.3180, lat: 1.5223 },
  { name: 'Taman Malihah', lon: 110.2571, lat: 1.5555 },
  { name: 'Kampung Sungai Maong', lon: 110.3076, lat: 1.5426 },
  { name: 'Desa Wira', lon: 110.3044, lat: 1.5104 },
  { name: 'Matang Jaya', lon: 110.2965, lat: 1.5750 },
  { name: 'Satok', lon: 110.3330, lat: 1.5530 },
  { name: 'Petra Jaya', lon: 110.3350, lat: 1.5750 },
];
// Depth bands (metres inside the model, never shown): light to dark blue. Red and amber stay reserved for official severity.
export const BANDS = [
  { from: 0.15, to: 0.5, rgb: [96, 176, 230], alpha: 150 },
  { from: 0.5, to: 1.5, rgb: [36, 112, 196], alpha: 185 },
  { from: 1.5, to: Infinity, rgb: [16, 54, 130], alpha: 210 },
];
export const bandOf = d => BANDS.findIndex(b => d > b.from && d <= b.to);

// The first hour each place has water over more than 15% of the ground within about 370 m.
export function firstHours(frames, { nx, ny, area }, places = PLACES) {
  return places.map(p => {
    const i = Math.floor((p.lon - area.west) / area.step), j = Math.floor((area.north - p.lat) / area.step), cells = [];
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (i + a >= 0 && j + b >= 0 && i + a < nx && j + b < ny) cells.push((j + b) * nx + i + a);
    const hour = frames.findIndex(d => cells.length && cells.filter(k => d[k] > 0).length / cells.length > 0.15);
    return { ...p, hour: hour < 0 ? null : hour };
  });
}

const COPY = {
  en: { open: 'Flood what-if', short: 'Flood', title: 'Flood what-if', close: 'Close', rain: 'Rain in 24 h', forecast: 'Forecast', tide: 'Tide', ordinary: 'Ordinary', king: 'King tide', river: 'River from the hills', usual: 'Usual', high: 'Swollen', run: 'Run', stop: 'Stop', play: 'Play', pause: 'Pause',
    working: (h, n) => `Working out hour ${h} of ${n}`, at: (h, mm) => `Hour ${h} · ${mm} mm of rain so far`, first: 'Water reaches these first', none: 'No listed place floods in this run.', dry: 'Not reached', notBy: h => `Not by hour ${h}`, hour: h => `hour ${h}`, hourLabel: 'Hour of the storm', done: 'Simulation finished.',
    shades: ['Shallow', 'Deeper', 'Deepest'],
    note: 'A scenario, not a forecast or a warning. Land heights can be wrong by metres, and unmapped drains and pumps are missing: read where water gathers, not how deep it is at an address. Tide, river flow, channel depths, barrage gates and drainage are assumed.',
    failed: 'The simulation could not start. The rest of the board is unaffected.', noForecast: 'Forecast unavailable. Choose a rain amount.' },
  ms: { open: 'Simulasi banjir', short: 'Banjir', title: 'Simulasi banjir', close: 'Tutup', rain: 'Hujan dalam 24 jam', forecast: 'Ramalan', tide: 'Air pasang', ordinary: 'Biasa', king: 'Pasang besar', river: 'Sungai dari hulu', usual: 'Biasa', high: 'Tinggi', run: 'Jalankan', stop: 'Henti', play: 'Main', pause: 'Jeda',
    working: (h, n) => `Mengira jam ${h} daripada ${n}`, at: (h, mm) => `Jam ${h} · ${mm} mm hujan setakat ini`, first: 'Air sampai di sini dahulu', none: 'Tiada tempat tersenarai dinaiki air dalam simulasi ini.', dry: 'Tidak sampai', notBy: h => `Belum pada jam ${h}`, hour: h => `jam ${h}`, hourLabel: 'Jam ribut', done: 'Simulasi selesai.',
    shades: ['Cetek', 'Lebih dalam', 'Paling dalam'],
    note: 'Ini senario, bukan ramalan atau amaran. Ketinggian tanah boleh tersilap beberapa meter, dan parit yang tidak dipetakan serta pam tiada: lihat di mana air berkumpul, bukan kedalaman di sesuatu alamat. Pasang surut, aliran sungai, kedalaman saluran, pintu barraj dan saliran ialah andaian.',
    failed: 'Simulasi tidak dapat dimulakan. Papan selebihnya tidak terjejas.', noForecast: 'Ramalan tiada. Pilih jumlah hujan.' },
  zh: { open: '洪水模拟', short: '洪水', title: '洪水模拟', close: '关闭', rain: '24小时雨量', forecast: '预报', tide: '潮汐', ordinary: '一般', king: '天文大潮', river: '上游来水', usual: '平常', high: '高涨', run: '开始', stop: '停止', play: '播放', pause: '暂停',
    working: (h, n) => `正在计算第${h}/${n}小时`, at: (h, mm) => `第${h}小时 · 累计雨量${mm}毫米`, first: '水最先到达的地方', none: '本次模拟中所列地点均未淹水。', dry: '未淹到', notBy: h => `至第${h}小时未淹到`, hour: h => `第${h}小时`, hourLabel: '暴雨第几小时', done: '模拟完成。',
    shades: ['较浅', '较深', '最深'],
    note: '这是情景模拟，不是预报或警报。地面高程可能有数米误差，地图未标注的沟渠和水泵未计入：请看水往哪里积聚，不要据此判断某一地址的水深。潮位、河流流量、河道深度、拦河闸和排水能力均为假设值。',
    failed: '模拟无法启动。看板其他部分不受影响。', noForecast: '无法取得预报。请选择雨量。' },
};
const RAIN_URL = 'https://api.open-meteo.com/v1/forecast?latitude=1.52&longitude=110.33&hourly=precipitation&forecast_hours=24&timezone=Asia%2FKuching';
const TIDES = { ordinary: 1.2, king: 2.9 }, RIVERS = { usual: 130, high: 800 };

export function setupFloodView({ getViewer, getMap, getDimension, getGround, getLang }) {
  const button = document.getElementById('floodLab'), frame = document.querySelector('.map-frame');
  if (!button || !frame) return null;
  const c = () => COPY[getLang()] || COPY.en;
  let panel, worker, frames = [], meta, rain = [], at = 0, timer, waiting, overlay, water = [], drawnViewer, corners, complete = false, listed = '', choice = { rain: '200', tide: 'king', river: 'high' };

  const el = (tag, attrs = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), attrs);
    node.append(...kids);
    return node;
  };
  const select = (name, label, options) => {
    const s = el('select', { id: `flood-${name}` }, ...options.map(([value, text]) => el('option', { value, textContent: text })));
    s.value = choice[name];
    // An old result under a new choice would mislead, so it goes.
    s.addEventListener('change', () => { choice[name] = s.value; stop(); erase(); frames = []; at = 0; rain = []; complete = false; refresh(); });
    return el('label', {}, el('span', { textContent: label }), s);
  };

  function build() {
    const t = c();
    const next = el('aside', { id: 'floodPanel', className: 'flood-panel' });
    next.setAttribute('aria-label', t.title);
    const close = el('button', { type: 'button', textContent: t.close, className: 'flood-close' });
    close.addEventListener('click', shut);
    const go = el('button', { type: 'button', id: 'floodRun', textContent: worker ? t.stop : t.run });
    go.addEventListener('click', () => worker ? stop() : run());
    const slider = el('input', { type: 'range', id: 'floodHour', min: 0, max: 24, step: 1, value: at });
    slider.setAttribute('aria-label', t.hourLabel);
    slider.addEventListener('input', () => { pause(); show(+slider.value); });
    const play = el('button', { type: 'button', id: 'floodPlay' });
    play.addEventListener('click', () => timer ? pause() : start());
    next.append(
      el('div', { className: 'flood-head' }, el('strong', { textContent: t.title }), close),
      el('div', { className: 'flood-choices' },
        select('rain', t.rain, [['forecast', t.forecast], ['100', '100 mm'], ['200', '200 mm'], ['350', '350 mm']]),
        select('tide', t.tide, [['ordinary', t.ordinary], ['king', t.king]]),
        select('river', t.river, [['usual', t.usual], ['high', t.high]]),
        go),
      el('div', { className: 'flood-time' }, play, slider),
      el('p', { id: 'floodStatus' }),
      el('p', { id: 'floodSaid', role: 'status', className: 'flood-said' }),
      el('ul', { className: 'flood-legend' }, ...BANDS.map((b, i) => {
        const key = el('i'); key.style.background = `rgb(${b.rgb})`;
        return el('li', {}, key, t.shades[i]); // no metres: the height data cannot support a depth
      })),
      el('h3', { textContent: t.first }), el('ol', { id: 'floodFirst' }),
      el('p', { className: 'flood-note', textContent: t.note }),
    );
    if (panel) panel.replaceWith(next); else frame.append(next);
    panel = next;
    listed = '';
    refresh();
  }

  function refresh() {
    if (!panel) return;
    const t = c(), q = id => panel.querySelector(id), have = frames.length;
    q('#floodRun').textContent = worker ? t.stop : t.run;
    q('#floodPlay').textContent = timer ? t.pause : t.play;
    q('#floodPlay').disabled = have < 2;
    q('#floodHour').disabled = have < 2;
    q('#floodHour').value = at;
    const fallen = Math.round(rain.slice(0, at).reduce((a, b) => a + b, 0));
    q('#floodStatus').textContent = !have ? (worker ? t.working(0, 24) : '') : t.at(at, fallen) + (worker ? ` · ${t.working(Math.min(have, 24), 24)}` : '');
    q('#floodHour').setAttribute('aria-valuetext', t.hour(at));
    const list = q('#floodFirst');
    const places = have < 2 ? [] : firstHours(frames, meta).sort((a, b) => (a.hour ?? 99) - (b.hour ?? 99));
    // Rebuilt only when it says something new, so focus and clicks are not lost while the storm plays.
    const says = JSON.stringify([have < 2, !!worker, complete, places.map(p => [p.name, p.hour])]) + (complete || worker ? '' : have);
    if (says === listed) return;
    listed = says;
    list.replaceChildren();
    if (have < 2) return;
    for (const p of places) {
      if (p.hour == null && worker) continue;
      const item = el('button', { type: 'button' }, el('span', { textContent: p.name }), el('b', { textContent: p.hour != null ? t.hour(p.hour) : complete ? t.dry : t.notBy(have - 1) }));
      item.addEventListener('click', () => visit(p));
      list.append(el('li', {}, item));
    }
    if (complete && places.every(p => p.hour == null)) list.append(el('li', { textContent: t.none }));
  }

  function visit(p) {
    if (p.hour != null) { pause(); show(p.hour); }
    if (getDimension() === '3d') {
      const C = window.Cesium, viewer = getViewer(), h = getGround()?.heightAt(p.lon, p.lat) || 0;
      viewer.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(p.lon, p.lat, h), 350), { offset: new C.HeadingPitchRange(0, C.Math.toRadians(-40), 1800), duration: 1.2 });
    } else getMap()?.setView([p.lat, p.lon], 15);
  }

  function erase() {
    overlay?.remove(); overlay = null;
    if (drawnViewer && !drawnViewer.isDestroyed()) { for (const p of water) drawnViewer.scene.primitives.remove(p); drawnViewer.scene.requestRender(); }
    water = [];
  }

  function draw2d(depth) {
    const map = getMap(), L = window.L;
    if (!map || !L) return;
    const { nx, ny, area } = meta, canvas = el('canvas', { width: nx, height: ny }), ctx = canvas.getContext('2d'), img = ctx.createImageData(nx, ny);
    for (let k = 0; k < depth.length; k++) {
      const b = bandOf(depth[k]); if (b < 0) continue;
      img.data.set([...BANDS[b].rgb, BANDS[b].alpha], k * 4);
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL();
    if (overlay) overlay.setUrl(url);
    else overlay = L.imageOverlay(url, [[area.south, area.west], [area.north, area.east]], { interactive: false, className: 'flood-image' }).addTo(map);
  }

  // In 3D the water is a surface lying at ground height plus depth, so buildings stand up out of it.
  function draw3d(depth) {
    const C = window.Cesium, viewer = getViewer(), ground = getGround();
    if (!C || !viewer || !ground) return;
    const { nx, ny, area } = meta;
    corners ||= Float32Array.from({ length: (nx + 1) * (ny + 1) }, (_, v) => ground.heightAt(area.west + (v % (nx + 1)) * area.step, area.north - Math.floor(v / (nx + 1)) * area.step));
    // A corner takes the mean depth of the wet cells around it, so the surface has no steps.
    const shared = (x, y) => {
      let sum = 0, count = 0;
      for (const [i, j] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
        const d = i >= 0 && j >= 0 && i < nx && j < ny ? depth[j * nx + i] : 0;
        if (d > 0) { sum += d; count++; }
      }
      return count ? sum / count : 0;
    };
    const next = [];
    BANDS.forEach((band, b) => {
      const cells = [];
      for (let k = 0; k < depth.length; k++) if (bandOf(depth[k]) === b) cells.push(k);
      if (!cells.length) return;
      const positions = new Float64Array(cells.length * 12), indices = new Uint32Array(cells.length * 6);
      cells.forEach((k, n) => {
        const i = k % nx, j = (k - i) / nx;
        [[0, 1], [1, 1], [1, 0], [0, 0]].forEach(([a, d], v) => {
          const x = i + a, y = j + d;
          const p = C.Cartesian3.fromDegrees(area.west + x * area.step, area.north - y * area.step, corners[y * (nx + 1) + x] + shared(x, y) + 0.5);
          positions.set([p.x, p.y, p.z], n * 12 + v * 3);
        });
        const o = n * 4;
        indices.set([o, o + 1, o + 2, o, o + 2, o + 3], n * 6);
      });
      const geometry = new C.Geometry({
        attributes: { position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: positions }) },
        indices, primitiveType: C.PrimitiveType.TRIANGLES, boundingSphere: C.BoundingSphere.fromVertices(positions),
      });
      next.push(viewer.scene.primitives.add(new C.Primitive({
        geometryInstances: new C.GeometryInstance({ geometry, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromBytes(...band.rgb, band.alpha)) } }),
        appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: true, renderState: { depthTest: { enabled: true }, depthMask: false } }),
        asynchronous: false, allowPicking: false,
      })));
    });
    for (const p of water) viewer.scene.primitives.remove(p);
    water = next; drawnViewer = viewer;
    viewer.scene.requestRender();
  }

  function show(hour) {
    at = Math.max(0, Math.min(hour, frames.length - 1));
    clearTimeout(waiting);
    if (frames[at]) {
      if (getDimension() !== '3d') draw2d(frames[at]);
      else if (window.Cesium && getViewer() && getGround()) draw3d(frames[at]);
      else waiting = setTimeout(() => panel && show(at), 500); // the 3D engine is still arriving
    }
    refresh();
  }

  function pause() { clearInterval(timer); timer = null; refresh(); }
  function start() {
    if (at >= frames.length - 1) at = 0;
    timer = setInterval(() => {
      if (at < frames.length - 1) show(at + 1);
      else if (!worker) pause();
    }, 700);
    refresh();
  }
  function stop() { worker?.terminate(); worker = null; pause(); }

  async function run() {
    stop(); erase(); frames = []; at = 0; rain = []; complete = false;
    panel.querySelector('#floodSaid').textContent = '';
    const mine = worker = new Worker(`./flood-worker.js?v=${version}`, { type: 'module' });
    refresh();
    let hourly;
    if (choice.rain === 'forecast') {
      try {
        const r = await fetch(RAIN_URL);
        hourly = (await r.json()).hourly.precipitation.slice(0, 24).map(Number);
        if (hourly.length !== 24 || !hourly.every(Number.isFinite)) throw Error('short forecast');
      } catch { if (mine === worker) { stop(); panel.querySelector('#floodStatus').textContent = c().noForecast; } return; }
    } else hourly = (await import(`./flood-model.js?v=${version}`)).storm(+choice.rain);
    if (mine !== worker) return;
    rain = hourly;
    const failed = () => { if (mine !== worker) return; stop(); panel.querySelector('#floodStatus').textContent = c().failed; };
    mine.onerror = failed;
    mine.onmessage = ({ data }) => {
      if (mine !== worker) return;
      if (data.type === 'error') return failed();
      if (data.type === 'done') { mine.terminate(); worker = null; complete = true; refresh(); panel.querySelector('#floodSaid').textContent = c().done; return; }
      meta = data; frames[data.hour] = data.depth;
      if (data.hour === 0) start();
      refresh();
    };
    mine.postMessage({ rain: hourly, tideM: TIDES[choice.tide], riverCms: RIVERS[choice.river] });
    if (getDimension() !== '3d') getMap()?.setView([1.53, 110.32], 12);
  }

  function shut() {
    stop(); erase(); frames = []; at = 0; complete = false; panel?.remove(); panel = null;
    button.setAttribute('aria-pressed', 'false'); button.focus();
  }

  button.disabled = false;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    if (panel) return shut();
    button.setAttribute('aria-pressed', 'true');
    build();
  });
  // A phone has room for one word, so the button row stays one line.
  const label = () => { button.textContent = window.innerWidth <= 720 ? c().short : c().open; button.title = c().open; };
  window.addEventListener('resize', label);
  const relabel = () => { label(); if (panel) build(); };
  relabel();
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // Switching 2D and 3D moves the water to the map now showing.
  new MutationObserver(() => { if (!panel) return; erase(); show(at); }).observe(frame, { attributes: true, attributeFilter: ['data-dim'] });
  return { close: shut };
}
