const version = new URL(import.meta.url).searchParams.get("v") || "";
const { validateBuildingAsset, buildingDimensions, buildingDimensionDescription } = await import(
  `./building-geometry.js?v=${encodeURIComponent(version)}`
);
const COPY = {
  en: { off:"3D buildings · pilot", on:"Hide 3D buildings", focus:"Focus pilot",
    idle:"Kota Padawan pilot · flat footprints where height is unknown.",
    busy:"Preparing the building pilot…", error:"Building layer unavailable. Use the 2D map; retry the pilot button.",
    count:"mapped footprints",
    flat:"Arnis world has its own terrain.", source:"Source", download:"Download Arnis world",
    world:"Arnis Java world · structurally checked; not play-tested.", dates:"Data dates", unknown:"Unnamed building" },
  ms: { off:"Bangunan 3D · rintis", on:"Sembunyikan bangunan 3D", focus:"Fokus rintis",
    idle:"Rintis Kota Padawan · tapak rata jika ketinggian tidak diketahui.",
    busy:"Menyediakan bangunan rintis…", error:"Lapisan bangunan tidak tersedia. Gunakan peta 2D; cuba butang rintis semula.",
    count:"tapak bangunan dipetakan",
    flat:"Dunia Arnis mempunyai rupa bumi sendiri.", source:"Sumber", download:"Muat turun dunia Arnis",
    world:"Dunia Java Arnis · struktur diperiksa; belum diuji dalam permainan.", dates:"Tarikh data", unknown:"Bangunan tanpa nama" },
  zh: { off:"3D建筑 · 试点", on:"隐藏3D建筑", focus:"定位试点",
    idle:"Kota Padawan试点 · 高度未知的建筑显示为平面轮廓。",
    busy:"正在准备建筑试点…", error:"建筑图层暂不可用。请使用2D地图，或再次点击试点按钮。",
    count:"个已绘制建筑轮廓",
    flat:"Arnis世界有自己的地形。", source:"来源", download:"下载Arnis世界",
    world:"Arnis Java世界 · 已检查文件结构，未在游戏中测试。", dates:"数据日期", unknown:"未命名建筑" },
};

export function setupBuildings3D({ getViewer, getDimension, setDimension, getLang, version, getGround=()=>null }) {
  const button=document.getElementById("buildingsToggle"), focusButton=document.getElementById("buildingsFocus");
  const status=document.getElementById("buildingsStatus"), attribution=document.getElementById("buildingsAttribution");
  const picked=document.getElementById("buildingSelection"), download=document.getElementById("arnisDownload");
  if (!button || !status || !focusButton || !picked || !download || !attribution) return null;
  let enabled=false, activation=null, error=false, layer=null, manifest=null, selection=null, world=null, handler=null;
  const features=new Map();
  const copy=()=>COPY[getLang()] || COPY.en;
  function render() {
    const c=copy();
    const busy = activation !== null;
    const visible=enabled && getDimension()==="3d";
    button.textContent=visible ? c.on : c.off;
    button.setAttribute("aria-pressed",String(visible)); button.disabled=busy;
    focusButton.textContent=c.focus; focusButton.disabled=!enabled || busy;
    download.textContent=c.download;
    status.textContent=busy ? c.busy : error ? c.error : enabled && manifest
      ? manifest.featureCount+" "+c.count+" · "+c.flat : c.idle;
    document.getElementById("arnisWorldNote").textContent=c.world;
    document.getElementById("buildingsDataDates").textContent=manifest ? c.dates+": OSM "+(manifest.osmBaseTime?.slice(0,10) || "—")+" · Overture "+(manifest.overture?.release || "—") : "";
    attribution.textContent=manifest?.attribution || "© OpenStreetMap contributors, Overture Maps Foundation";
    picked.replaceChildren();
    if (selection) {
      const p=selection.properties, title=document.createElement("strong"), detail=document.createElement("span"), link=document.createElement("a");
      title.textContent=p.name || c.unknown;
      detail.textContent=buildingDimensionDescription(p, getLang());
      if (p.overtureId) detail.textContent+=" · Overture ID: "+p.overtureId;
      link.textContent=c.source; link.href=p.sourceUrl; link.target="_blank"; link.rel="noopener";
      picked.append(title,detail,link);
    }
    picked.hidden=!selection || !visible;
    document.getElementById("buildingsDetails").dataset.layerState=error?"error":busy?"busy":enabled?"on":"off";
  }
  function focus() {
    const viewer=getViewer(), C=window.Cesium;
    if (!viewer || !manifest || getDimension()!=="3d") return;
    const b=manifest.bounds;
    const sphere=C.BoundingSphere.fromRectangle3D(C.Rectangle.fromDegrees(b.west,b.south,b.east,b.north));
    const reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    viewer.camera.flyToBoundingSphere(sphere,{offset:new C.HeadingPitchRange(C.Math.toRadians(25),C.Math.toRadians(-40),1900),duration:reducedMotion ? 0 : 0.7});
    button.closest?.(".map-panel")?.scrollIntoView({ block: "start", behavior: "instant" });
    viewer.scene.requestRender();
  }
  async function load(signal) {
    if (layer) return;
    const base="./data/buildings/", suffix="?v="+encodeURIComponent(version);
    const read=async name=>{
      const r=await fetch(base+name+suffix,{signal});
      if (!r.ok) throw new Error("Building asset HTTP "+r.status);
      return r.json();
    };
    const [fc,meta,wm]=await Promise.all([read("padawan-pilot.geojson"),read("manifest.json"),read("world-manifest.json")]);
    if (signal.aborted || getDimension() !== "3d") return;
    validateBuildingAsset(fc,meta);
    if (wm.generator!=="Arnis" || wm.verification?.structurallyVerified!==true
      || !Number.isFinite(wm.bytes) || wm.bytes<=0 || wm.bytes>24*1024*1024) throw new Error("Arnis world not verified");
    const viewer=getViewer(), C=window.Cesium;
    if (!viewer || !C) throw new Error("3D viewer unavailable");
    const source=new C.CustomDataSource("padawan-building-pilot");
    source.show = false;
    const hierarchy=rings=>new C.PolygonHierarchy(
      C.Cartesian3.fromDegreesArray(rings[0].slice(0,-1).flat()),
      rings.slice(1).map(r=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(r.slice(0,-1).flat()))));
    for (const f of fc.features) {
      const p=f.properties;
      const { base, wallTop } = buildingDimensions(p);
      const ring=f.geometry.coordinates[0], at=q=>getGround()?.heightAt(...q) || 0, ground=at(ring[0]);
      const floor=ground && !base ? Math.min(...ring.map(at))-1 : ground+(base||0);
      const id="building:"+f.id;
      source.entities.add({id,name:p.name || p.kind || "Building",polygon:{
        hierarchy:hierarchy(f.geometry.coordinates),
        ...(wallTop !== null ? { height: floor, extrudedHeight: ground+wallTop } : {}),
        material:C.Color.fromCssColorString(p.osmId===958011498?"#1f4e79":"#b7c5ce"),outline:false,
      }});
    }
    const b=meta.bounds;
    source.entities.add({id:"building-pilot-boundary",polyline:{
      positions:C.Cartesian3.fromDegreesArray([b.west,b.south,b.east,b.south,b.east,b.north,b.west,b.north,b.west,b.south]),
      width:2,material:C.Color.fromCssColorString("#b45309"),clampToGround:true}});
    // A dedicated data source survives operational marker refreshes.
    await viewer.dataSources.add(source);
    if (signal.aborted || getDimension() !== "3d") {
      viewer.dataSources.remove?.(source, true);
      return;
    }
    for (const f of fc.features) features.set("building:" + f.id, f);
    layer=source; manifest=meta; world=wm;
    handler=new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction(event=>{
      if (!enabled) return;
      const hit=viewer.scene.pick(event.position);
      selection=features.get(hit?.id?.id) || null; render();
    },C.ScreenSpaceEventType.LEFT_CLICK);
  }
  button.addEventListener("click",async()=>{
    if (activation) return;
    if (enabled && getDimension()==="3d") {enabled=false; layer.show=false; selection=null; render(); document.dispatchEvent?.(new Event("pilot-buildings-hidden")); return;}
    const previousDimension=getDimension();
    const operation = new AbortController();
    activation = operation;
    error=false;
    render();
    let timer;
    try {
      await setDimension("3d");
      if (operation.signal.aborted) return;
      if (getDimension() !== "3d") throw new Error("3D viewer unavailable");
      timer = setTimeout(() => operation.abort(new DOMException("Building pilot timed out", "TimeoutError")), 15000);
      await load(operation.signal);
      if (operation.signal.aborted && operation.signal.reason?.name === "TimeoutError") throw operation.signal.reason;
      if (operation.signal.aborted || getDimension() !== "3d") return;
      enabled=true; layer.show=getDimension()==="3d";
      document.dispatchEvent?.(new Event("pilot-buildings-active"));
      focus();
    } catch (e) {
      if (operation.signal.aborted && operation.signal.reason?.name !== "TimeoutError") return;
      error=true; enabled=false; if (layer) layer.show=false;
      console.warn("Building pilot unavailable",e.message);
      if (previousDimension==="2d") await setDimension("2d");
    } finally {
      clearTimeout(timer);
      operation.abort();
      if (activation === operation) activation = null;
      render();
      getViewer()?.scene.requestRender();
    }
  });
  focusButton.addEventListener("click",async()=>{
    await setDimension("3d"); focus();
  });
  document.addEventListener("operator-language",render);
  document.addEventListener("regional-buildings-active",()=>{
    activation?.abort();
    enabled=false; selection=null; if(layer) layer.show=false; render();
  });
  render();
  return { dimensionChanged(dim) {
    if (dim === "2d") activation?.abort();
    if (layer) layer.show=enabled && dim==="3d";
    if (dim==="3d" && enabled) focus();
    render();
  }};
}
