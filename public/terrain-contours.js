// Bound to the checked-in Batu Kitang product. The map never loads the DEM.
const ROOT = "./data/contours/batu-kitang-v1";

const copy = {
  en: {
    title: "Surface contours · Batu Kitang", focus: "See pilot area", hide: "Hide contours", loading: "Loading contours…",
    unavailable: "Contours unavailable. Try again.", outside: "Outside Batu Kitang contour coverage.",
    key: "Contours · 10 m / 50 m bold",
    legend: "10 m between lines · bold every 50 m. At wide zoom, only bold lines appear.",
    method: "Elevation of the land surface, including trees and buildings, relative to EGM2008. The river gauge uses a separate reference. Contours show relief. Flood extent and depth require other evidence.",
    source: "Elevation source and coverage",
  },
  ms: {
    title: "Kontur permukaan · Batu Kitang", focus: "Lihat kawasan rintis", hide: "Tutup kontur", loading: "Memuatkan kontur…",
    unavailable: "Kontur tidak dapat dimuatkan. Cuba lagi.", outside: "Di luar liputan kontur Batu Kitang.",
    key: "Kontur · 10 m / 50 m tebal",
    legend: "Sela kontur 10 m · garis tebal setiap 50 m. Pada skala luas, hanya garis tebal dipaparkan.",
    method: "Ketinggian permukaan termasuk pokok dan bangunan, relatif kepada EGM2008. Tolok sungai menggunakan rujukan berasingan. Kontur menunjukkan bentuk muka bumi. Keluasan dan kedalaman banjir memerlukan bukti lain.",
    source: "Sumber dan liputan ketinggian",
  },
  zh: {
    title: "地表等高线 · Batu Kitang", focus: "查看试点范围", hide: "隐藏等高线", loading: "正在加载等高线…",
    unavailable: "暂无法加载等高线，请重试。", outside: "已超出 Batu Kitang 等高线覆盖范围。",
    key: "等高线 · 10 米 / 粗线 50 米",
    legend: "等高距 10 米 · 每 50 米绘制粗线。缩小地图时只显示粗线。",
    method: "以 EGM2008 为基准的地表高程，包括树木和建筑物。水位站采用独立基准。等高线展示地势。确定洪水范围和深度需要其他证据。",
    source: "高程来源和覆盖范围",
  },
};

export function validContourProduct(manifest, data) {
  const bounds = manifest?.bounds;
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) return false;
  const [west, south, east, north] = bounds;
  return west < east && south < north && manifest.intervalM === 10 && manifest.indexIntervalM === 50
    && manifest.verticalDatum === "EGM2008" && data?.type === "FeatureCollection"
    && Array.isArray(data.features) && data.features.length > 0 && data.features.length === manifest.featureCount
    && data.features.every(({ geometry, properties }) =>
      Number.isInteger(properties?.elevationM) && properties.elevationM % manifest.intervalM === 0
      && properties.index === (properties.elevationM % manifest.indexIntervalM === 0)
      && geometry?.type === "LineString" && geometry.coordinates.length >= 2
      && geometry.coordinates.every(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north));
}

export function mountTerrain({ map, leaflet, root, getLanguage, getDimension }) {
  const toggle = root.querySelector("button");
  const focus = root.querySelector("[data-contour-focus]");
  const status = root.querySelector("[role=status]");
  const method = root.querySelector("[data-contour-method]");
  const source = root.querySelector("a");
  const key = root.closest(".map-panel").querySelector("#contourLegend");
  const disclosure = root.closest("details");
  const hide = key.querySelector("button");
  const pane = map.createPane("surfaceContours");
  pane.style.zIndex = 365;
  const renderer = leaflet.canvas({ pane: "surfaceContours" });
  let product, controller, lines, bounds, detailed;
  let mode = "off";

  function render() {
    const labels = copy[getLanguage()] || copy.en;
    root.hidden = getDimension() !== "2d";
    toggle.textContent = labels.title;
    toggle.setAttribute("aria-pressed", String(mode === "ready" || mode === "loading"));
    focus.textContent = labels.focus;
    focus.hidden = mode !== "ready";
    method.hidden = mode !== "ready";
    source.textContent = labels.source;
    method.querySelector("p").textContent = product
      ? `${labels.method} ${product.manifest.attribution}. ${product.manifest.licenseNotice}` : labels.method;
    key.hidden = mode !== "ready";
    const inside = mode === "ready" && map.getBounds().intersects(bounds);
    key.querySelector("span").textContent = inside ? labels.key : labels.outside;
    hide.textContent = labels.hide;
    status.textContent = mode === "ready"
      ? (inside ? labels.legend : labels.outside)
      : mode === "off" ? "" : labels[mode];
  }

  function draw() {
    if (mode !== "ready") return;
    const nextDetail = map.getZoom() >= 13;
    if (lines && detailed === nextDetail) return;
    detailed = nextDetail;
    if (lines) map.removeLayer(lines);
    lines = leaflet.geoJSON(product.data, {
      renderer,
      pane: "surfaceContours",
      filter: feature => feature.properties.index || detailed,
      style: feature => ({
        color: "#826343",
        weight: feature.properties.index ? 1.8 : 1,
        opacity: feature.properties.index ? 0.94 : 0.7,
      }),
      onEachFeature: (feature, line) => line.bindTooltip(`${feature.properties.elevationM} m`),
    }).addTo(map);
  }

  function showArea() {
    disclosure.open = false;
    disclosure.querySelector("summary").focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (mode !== "ready") return;
      map.getContainer().closest(".map-panel").scrollIntoView({ block: "start", behavior: "instant" });
      map.invalidateSize({ pan: false });
      map.fitBounds(bounds, { animate: false, padding: [24, 24], maxZoom: 14 });
    });
  }
  function clear() {
    controller?.abort();
    controller = null;
    if (lines) map.removeLayer(lines);
    lines = null;
    if (map.hasLayer(renderer)) map.removeLayer(renderer);
    if (mode === "ready") map.attributionControl?.removeAttribution("Copernicus DEM GLO-30");
    mode = "off";
    render();
  }

  toggle.addEventListener("click", async () => {
    if (mode === "loading" || mode === "ready") { clear(); return; }
    const request = new AbortController();
    controller = request;
    mode = "loading";
    render();
    try {
      if (!product) {
        const read = async suffix => {
          const response = await fetch(ROOT + suffix, { signal: request.signal });
          if (!response.ok) throw new Error("Contour data unavailable");
          return response.json();
        };
        const [manifest, data] = await Promise.all([read(".json"), read(".geojson")]);
        if (!validContourProduct(manifest, data)) throw new Error("Invalid contour data");
        product = { manifest, data };
      }
      if (controller !== request || getDimension() !== "2d") return;
      const [west, south, east, north] = product.manifest.bounds;
      bounds = leaflet.latLngBounds([south, west], [north, east]);
      mode = "ready";
      map.attributionControl?.addAttribution("Copernicus DEM GLO-30");
      showArea();
      draw();
    } catch {
      if (controller === request) mode = "unavailable";
    } finally {
      if (controller === request) { controller = null; render(); }
    }
  });
  focus.addEventListener("click", showArea);
  hide.addEventListener("click", () => {
    clear();
    disclosure.querySelector("summary").focus({ preventScroll: true });
  });
  map.on("moveend", render);
  map.on("zoomend", draw);
  render();
  return { clear, render };
}
