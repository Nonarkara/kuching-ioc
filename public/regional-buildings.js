const version=new URL(import.meta.url).searchParams.get('v')||'';
const {tilesForBounds,TileCache,validateRegionManifest}=await import(`./building-tiles.js?v=${encodeURIComponent(version)}`);
const {validateBuildingAsset,buildingDimensions,buildingDimensionDescription}=await import(`./building-geometry.js?v=${encodeURIComponent(version)}`);
const {filterViewportSamples}=await import(`./spatial-guard.js?v=${encodeURIComponent(version)}`);
const COPY={
  en:{tools:'Tools',layers:'Map layers',open:'3D city',back:'Return to 2D',assembly:'Sarawak Assembly',
    idle:'Explore places in 3D, or open Map layers for rivers, drainage and sources.',busy:'Preparing mapped buildings…',
    zoom:'Zoom closer to see buildings. The city layer loads one neighbourhood at a time.',empty:'No mapped footprints in this view. This does not prove there are no buildings.',
    error:'Some building data is unavailable. Retry 3D or use 2D; the other map layers still work.',
    count:'mapped pieces',date:'Data',footprints:'Unknown dimensions appear as flat footprints.',
    selected:'Building',source:'Original source',
    dun:'Assembly · mapped parts and source dimensions.',manifest:'Coverage & methods',about:'About this city model',
    evidence:'Dated Overture/OSM building footprints provide geographic context. Only explicit source dimensions create vertical walls. Unknown heights or raised bases without provenance appear as flat footprints. Tagged roof height can locate the top of a wall. Roof shapes need source geometry. Missing buildings and errors are possible. Buildings are not occupancy, exposed population or measured flood depth. Pan and zoom to explore; select a building for its original source. The existing river and drainage layers provide separate evidence.'},
  ms:{tools:'Alat',layers:'Lapisan peta',open:'Bandar 3D',back:'Kembali ke 2D',assembly:'DUN Sarawak',
    idle:'Terokai tempat dalam 3D, atau buka Lapisan peta untuk sungai, saliran dan sumber.',busy:'Menyediakan bangunan dipetakan…',
    zoom:'Zum lebih dekat untuk melihat bangunan. Lapisan bandar dimuatkan mengikut kawasan kejiranan.',empty:'Tiada tapak dipetakan dalam paparan ini. Ini tidak membuktikan tiada bangunan.',
    error:'Sebahagian data bangunan tidak tersedia. Cuba 3D semula atau gunakan 2D; lapisan peta lain masih berfungsi.',
    count:'bahagian dipetakan',date:'Data',footprints:'Dimensi yang tidak diketahui dipaparkan sebagai tapak rata.',
    selected:'Bangunan',source:'Sumber asal',
    dun:'DUN · bahagian dipetakan dan dimensi sumber.',manifest:'Liputan dan kaedah',about:'Tentang model bandar ini',
    evidence:'Tapak bangunan Overture/OSM bertarikh memberi konteks geografi. Hanya dimensi daripada sumber menghasilkan dinding tegak. Ketinggian atau aras dasar yang tidak disahkan dipaparkan sebagai tapak rata. Ketinggian bumbung dalam data boleh menentukan aras atas dinding. Bentuk bumbung memerlukan geometri sumber. Bangunan mungkin tiada atau mengandungi ralat. Model tidak menunjukkan penghunian, penduduk terdedah atau kedalaman banjir yang diukur. Gerakkan dan zum peta; pilih bangunan untuk sumber asal. Lapisan sungai dan saliran sedia ada ialah bukti berasingan.'},
  zh:{tools:'工具',layers:'地图图层',open:'探索3D城市',back:'返回2D',assembly:'砂拉越州议会',
    idle:'以3D探索地点，或打开地图图层查看河流、排水和来源。',busy:'正在准备已绘制建筑…',
    zoom:'请放大查看建筑。城市图层按街区加载。',empty:'当前视野没有已绘制轮廓。这不代表没有建筑。',
    error:'部分建筑数据暂不可用。请重试3D或使用2D；其他地图图层仍可使用。',
    count:'个已绘制分片',date:'数据',footprints:'尺寸未知的建筑显示为平面轮廓。',
    selected:'建筑',source:'原始来源',
    dun:'州议会：已绘制的建筑部分与来源尺寸。',manifest:'覆盖与方法',about:'关于此城市模型',
    evidence:'有日期的Overture/OSM建筑轮廓提供地理背景。垂直墙体仅使用来源中的明确尺寸。高度未知或架空底部缺少依据的建筑显示为平面轮廓。记录的屋顶高度可以确定墙顶标高。屋顶形状需要来源几何数据。可能有遗漏或错误。建筑模型不代表入住情况、受灾人口或实测洪水深度。移动及放大地图探索，选择建筑查看原始来源。现有河流及排水图层提供独立证据。'}
};
export { COPY as REGIONAL_COPY };

// A separate collection shares Cesium's depth buffer; never touches viewer.entities.
export function setupRegionalBuildings({getViewer,getDimension,setDimension,getLang}) {
  const $=id=>document.getElementById(id),button=$('regionalBuildings'),assembly=$('assemblyFocus');
  if(!button||!assembly)return null;
  const cache=new TileCache(),primitives=new Map(),metaById=new Map();
  let enabled=false,manifest=null,active=null,generation=0,state='idle',count=0,destination=false,handler=null,activation=null,activatedAt=0;
  const c=()=>COPY[getLang()]||COPY.en;
  const base='./data/buildings/greater-kuching/';
  const checkAbort=signal=>{if(signal?.aborted)throw signal.reason||new DOMException('Canceled','AbortError');};
  const pause=(ms,signal)=>new Promise((resolve,reject)=>{
    checkAbort(signal);
    const abort=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);reject(signal.reason);};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);
    signal?.addEventListener('abort',abort,{once:true});
  });
  // Backoff is 1.6s total, excluding the network attempts. Every attempt and
  // wait belongs to its view; a full minute without a tile is not tried again; no AbortSignal.any/timeout support is required.
  async function readText(path,signal,timeoutMs){
    const backoff=[400,1200];
    for(let attempt=0;;attempt++){
      checkAbort(signal);
      const request=new AbortController(),abort=()=>request.abort(signal.reason);
      signal?.addEventListener('abort',abort,{once:true});
      const timer=setTimeout(()=>request.abort(new DOMException('Request timed out','TimeoutError')),timeoutMs);
      try{
        const response=await fetch(base+path+'?v='+version,{signal:request.signal});
        if(!response.ok){const error=Error('Building asset HTTP '+response.status);
          error.retryable=[408,429].includes(response.status)||response.status>=500&&response.status<=599;throw error;}
        const raw=await response.text();checkAbort(request.signal);checkAbort(signal);return raw;
      }catch(error){
        checkAbort(signal);
        const transient=error.retryable===true||(error.name==='TimeoutError'&&timeoutMs<60000)||error instanceof TypeError;
        if(!transient||attempt===backoff.length)throw error;
      }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
      await pause(backoff[attempt],signal);
    }
  }
  const fetchTile=async(meta,signal)=>{
      const raw=await readText(meta.key+'.json',signal,60000);
      if(raw.length>4*1024*1024||new TextEncoder().encode(raw).length!==meta.bytes)throw Error('Tile size mismatch');
      const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(b=>b.toString(16).padStart(2,'0')).join('');
      if(digest!==meta.sha256)throw Error('Tile hash mismatch');
      const fc=JSON.parse(raw);
      if(meta.featureCount===0){if(fc.type!=='FeatureCollection'||fc.features?.length!==0)throw Error('Invalid empty tile');}
      else validateBuildingAsset(fc,{...meta,crs:'EPSG:4326'});
      checkAbort(signal);return fc;
  };
  function render(){const text=c(),visible=enabled&&getDimension()==='3d';
    button.textContent=visible||activation?text.back:text.open;
    // Return to 2D stays available from the first moment: on a slow line the 3D
    // engine alone can take most of a minute.
    button.disabled=false;assembly.disabled=!!activation;
    button.setAttribute('aria-pressed',String(visible));
    $('viewToolsLabel').textContent=text.tools;$('mapOptionsLabel').textContent=text.layers;assembly.textContent=text.assembly;
    $('regionalEvidenceTitle').textContent=text.about;$('regionalEvidenceText').textContent=text.evidence;
    $('regionalManifest').textContent=text.manifest;
    const status=$('regionalStatus');
    // Error state is sticky until the next activation rewrites it. Otherwise
    // a stranded user in 2D sees the idle hint and never learns the city model
    // failed. Order matters: error first, then 2D-idle, then 3D-busy/zoom/empty/ready.
    // The 2D-idle case now renders nothing: "Explore places in 3D, or open Map
    // layers…" named the 3D-city and Map-layers buttons sitting right beside it,
    // and cost a row of the map for the privilege. Every real state below it
    // still writes here.
    status.textContent=state==='error'?text.error
      :activation?text.busy
      :!visible?''
      :state==='busy'?text.busy
      :state==='zoom'?text.zoom
      :state==='empty'?text.empty
      :`${count.toLocaleString()} ${text.count} · ${text.date} ${manifest?.release||'—'}. ${text.footprints}`;
    if(destination&&visible)status.textContent+=' '+text.dun;
    status.hidden=!status.textContent;
    $('regionalAttribution').hidden=!visible;
  }
  function clear(){for(const {collection,primitive} of primitives.values())collection.remove(primitive);primitives.clear();metaById.clear();count=0;$('regionalSelection').hidden=true;}
  function cancel(){generation++;active?.abort();active=null;}
  function cancelActivation(){activation?.abort();activation=null;}
  async function getManifest(signal){checkAbort(signal);if(manifest)return manifest;
      const raw=await readText('manifest.json',signal,15000);
      const parsed=validateRegionManifest(JSON.parse(raw));checkAbort(signal);
      manifest=parsed;
      $('regionalAttribution').textContent=manifest.attribution;
      return manifest;
  }
  function addTile(key, fc) {
    const C = window.Cesium;
    const scene = getViewer().scene;
    const onGround = scene.groundPrimitives && C.GroundPrimitive?.isSupported(scene);
    const walls = [];
    const footprints = [];
    const hierarchy = rings => new C.PolygonHierarchy(
      C.Cartesian3.fromDegreesArray(rings[0].slice(0, -1).flat()),
      rings.slice(1).map(ring => new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(ring.slice(0, -1).flat()))),
    );
    for (const feature of fc.features) {
      const properties = feature.properties;
      const id = 'regional:' + feature.id;
      const { base, wallTop } = buildingDimensions(properties);
      const hasWalls = wallTop !== null;
      const instance = new C.GeometryInstance({
        id,
        geometry: new C.PolygonGeometry({
          polygonHierarchy: hierarchy(feature.geometry.coordinates),
          ...(hasWalls ? { height: base, extrudedHeight: wallTop } : {}),
          vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT,
        }),
        attributes: {
          color: C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(hasWalls ? '#d5d2ca' : '#aab9bd')),
        },
      });
      (hasWalls ? walls : footprints).push(instance);
      metaById.set(id, properties);
    }

    function add(suffix, instances, ground, closed) {
      if (!instances.length) return;
      const collection = ground ? scene.groundPrimitives : scene.primitives;
      const Primitive = ground ? C.GroundPrimitive : C.Primitive;
      const primitive = collection.add(new Primitive({
        geometryInstances: instances,
        appearance: new C.PerInstanceColorAppearance({ closed, translucent: false }),
        asynchronous: true,
      }));
      primitives.set(key + suffix, { collection, primitive });
    }
    add('/walls', walls, false, true);
    add('/footprints', footprints, onGround, false);
  }
  async function refresh(boundsOverride){if(!enabled||getDimension()!=='3d')return;
    cancel();const ticket=generation,controller=new AbortController();active=controller;
    try{
      render();
      await getManifest(controller.signal);if(ticket!==generation)return;
      const C=window.Cesium,v=getViewer();
      // Bounds source: an explicit small box around the activation target is
      // used for the initial fly. With reduced motion enabled, `flyToBounding
      // Sphere` with `duration:0` declares its `complete` callback before
      // Cesium's render loop has actually moved the camera, so canvas-corner
      // sampling would still see the default home view and produce a city-
      // wide rectangle that trips the 25-tile budget. The override is small
      // (~1 km box) so the 25-tile budget always passes. After the first
      // successful load, `moveEnd` calls refresh() with no override, so the
      // user-pan path still uses the canvas corners.
      let bounds=null;
      if(boundsOverride){bounds=boundsOverride;}
      else{const canvas=v.scene.canvas,points=[];
        // computeViewRectangle may include the ellipsoid horizon far outside
        // the visible neighbourhood. Intersect the actual canvas corners
        // instead. Off-globe means sky beyond the horizon, not sea: sea still
        // intersects the ellipsoid. Use surviving samples conservatively.
        for(const x of [0,canvas.clientWidth/2,canvas.clientWidth])for(const y of [0,canvas.clientHeight/2,canvas.clientHeight]){
          const p=v.camera.pickEllipsoid(new C.Cartesian2(x,y),v.scene.globe.ellipsoid);
          if(p){const ll=C.Cartographic.fromCartesian(p);points.push([C.Math.toDegrees(ll.longitude),C.Math.toDegrees(ll.latitude)]);}
        }
        // Filter out horizon rays and out-of-theater projections that blow out tile budgets.
        const validPoints=filterViewportSamples(points,manifest?.bounds||null,0.05);
        const pts=validPoints.length>=2?validPoints:(validPoints.length===1?[
          [validPoints[0][0]-0.005,validPoints[0][1]-0.005],
          [validPoints[0][0]+0.005,validPoints[0][1]+0.005]
        ]:(points.length>=2?points:[]));
        // Two samples may bracket a useful rectangle; degenerate bounds draw none.
        if(pts.length>=2)bounds={south:Math.min(...pts.map(p=>p[1])),north:Math.max(...pts.map(p=>p[1])),west:Math.min(...pts.map(p=>p[0])),east:Math.max(...pts.map(p=>p[0]))};
      }
      const keys=tilesForBounds(bounds,14,25);
      clear();
      if(!bounds||keys===null){state='zoom';render();v.scene.requestRender();return;}
      const wanted=new Map(manifest.tiles.map(t=>[t.key,t]));
      const pending=(keys||[]).filter(k=>wanted.has(k));
      if(pending.reduce((n,k)=>n+wanted.get(k).bytes,0)>16*1024*1024){state='zoom';render();v.scene.requestRender();return;}
      state='busy';render();const results=[];
      await Promise.all(Array.from({length:4},async()=>{while(pending.length){checkAbort(controller.signal);const key=pending.shift(),meta=wanted.get(key);let item=cache.get(key);
        if(!item){const fc=await fetchTile(meta,controller.signal);checkAbort(controller.signal);cache.put(key,fc,meta.bytes);item={data:fc};}
        // Decode complete tiles for cache reuse, draw only geometry intersecting
        // this viewport. Dense neighbours must not inflate the visible budget.
        const features=item.data.features.filter(f=>{
          const ring=f.geometry.coordinates[0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
          return Math.max(...xs)>=bounds.west&&Math.min(...xs)<=bounds.east&&Math.max(...ys)>=bounds.south&&Math.min(...ys)<=bounds.north;
        });
        results.push([key,{type:'FeatureCollection',features}]);
      }}));
      if(ticket!==generation||!enabled||getDimension()!=='3d')return;
      if(results.reduce((n,[,fc])=>n+fc.features.length,0)>12000){state='zoom';render();v.scene.requestRender();return;}
      for(const [key,fc] of results){addTile(key,fc);count+=fc.features.length;}
      state=count?'ready':'empty';render();v.scene.requestRender();
    }catch(e){if(ticket!==generation)return;controller.abort();clear();state='error';render();console.warn('Regional buildings unavailable:',e.message);getViewer()?.scene.requestRender();}
    finally{if(ticket===generation)active=null;}
  }
  function inspect(event){if(!enabled)return;const hit=getViewer().scene.pick(event.position),p=metaById.get(hit?.id),node=$('regionalSelection');node.replaceChildren();node.hidden=!p;if(!p)return;
    const text=c(),description=document.createElement('span'),link=document.createElement('a');
    const name=p.buildingId==='2325b16f-1f4f-4564-8825-6496ad586310'?text.assembly:(p.name||text.selected);
    description.textContent=`${name} · ${buildingDimensionDescription(p, getLang())}. `;
    link.textContent=text.source;link.href=p.sourceUrl;link.target='_blank';link.rel='noopener';node.append(description,link);
  }
  async function activate(isAssembly=false){
    // A second click while loading means "take me back", unless it is the tail
    // of a double-click.
    if(activation){
      if(isAssembly||Date.now()-activatedAt<800)return;
      cancelActivation();enabled=false;state='idle';cancel();clear();await setDimension('2d');render();return;
    }
    activatedAt=Date.now();
    if(enabled&&getDimension()==='3d'&&!isAssembly){enabled=false;cancel();clear();await setDimension('2d');render();return;}
    const operation=new AbortController();activation=operation;state='busy';render();
    try{await setDimension('3d');checkAbort(operation.signal);const v=getViewer(),C=window.Cesium;if(!v||getDimension()!=='3d')throw Error('3D unavailable');
      await getManifest(operation.signal);checkAbort(operation.signal);
      if(getDimension()!=='3d')return;
      enabled=true;state='busy';destination=isAssembly;document.dispatchEvent(new Event('regional-buildings-active'));
      if(!handler){handler=new C.ScreenSpaceEventHandler(v.scene.canvas);handler.setInputAction(inspect,C.ScreenSpaceEventType.LEFT_CLICK);v.camera.moveStart.addEventListener(cancel);v.camera.moveEnd.addEventListener(refresh);}
      // A local-scale camera gives useful neighbourhood detail immediately.
      const lon=isAssembly?110.34786:110.3258,lat=isAssembly?1.56173:1.4277;
      // Pre-compute a ~1 km box around the target so the post-fly refresh
      // can draw the neighbourhood even when the camera is still mid-flight
      // (reduced motion + duration:0 fires `complete` synchronously).
      const d=0.005;
      const initialBounds={south:lat-d,north:lat+d,west:lon-d,east:lon+d};
      v.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(lon,lat),100),{offset:new C.HeadingPitchRange(C.Math.toRadians(15),C.Math.toRadians(-58),isAssembly?850:1400),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.7,complete:()=>refresh(initialBounds)});
      document.querySelector('.map-panel')?.scrollIntoView({block:'start',behavior:'instant'});render();
    }catch(e){if(!operation.signal.aborted){state='error';enabled=false;await setDimension('2d');render();console.warn('Regional activation failed:',e.message);}}
    finally{if(activation===operation){activation=null;render();}}
  }
  button.addEventListener('click',()=>activate());assembly.addEventListener('click',()=>activate(true));
  document.addEventListener('operator-language',()=>{render();$('regionalSelection').hidden=true;});
  document.addEventListener('pilot-buildings-active',()=>{enabled=false;cancelActivation();cancel();clear();render();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const tools=$('viewTools');if(tools.open){tools.open=false;tools.querySelector('summary').focus();}}});
  let resizeTimer;
  window.addEventListener?.('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refresh,150);});
  render();
  return {dimensionChanged(){if(getDimension()!=='3d'){cancelActivation();cancel();clear();}else if(enabled&&!activation)refresh();render();}};
}
