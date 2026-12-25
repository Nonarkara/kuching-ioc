const version=new URL(import.meta.url).searchParams.get('v')||'';
const {tilesForBounds,TileCache,validateRegionManifest}=await import(`./building-tiles.js?v=${encodeURIComponent(version)}`);
const {validateBuildingAsset,buildingDimensions,buildingDimensionDescription}=await import(`./building-geometry.js?v=${encodeURIComponent(version)}`);
const {roofFor}=await import(`./roofs.js?v=${encodeURIComponent(version)}`);
const {filterViewportSamples}=await import(`./spatial-guard.js?v=${encodeURIComponent(version)}`);
const {createOverview,ASSEMBLY,BAZAAR,PITCHED}=await import(`./city-overview.js?v=${encodeURIComponent(version)}`);
const COPY={
  en:{tools:'Tools',layers:'Map layers',open:'3D city',back:'Return to 2D',assembly:'Sarawak Assembly',go:'Assembly',bazaar:'Old Bazaar',rows:'Old shophouse row',
    idle:'Explore places in 3D, or open Map layers for rivers, drainage and sources.',busy:'Preparing mapped buildings…',sharp:'Sharpening the ground picture…',
    zoom:'Zoom closer to see buildings. The city layer loads one neighbourhood at a time.',empty:'No mapped footprints in this view. This does not prove there are no buildings.',
    error:'Some building data is unavailable. Retry 3D or use 2D; the other map layers still work.',
    count:'mapped pieces',date:'Data',footprints:'Unknown dimensions appear as flat footprints.',city:'Heights: satellite estimate, 2023. Flat shapes have none. Roofs are drawn.',
    roofMapped:'Roof shape from the map',roofDrawn:'Roof drawn, not surveyed',
    selected:'Building',source:'Original source',
    dun:'Assembly: mapped shape, details drawn from photographs.',old:'Old rows: outlines mapped, heights estimated; shops, roofs and colours drawn.',manifest:'Coverage & methods',about:'About this city model',
    evidence:'Dated Overture/OSM building footprints provide geographic context. Where the map records a height, it is used. Other heights are estimates read from Google Open Buildings 2.5D (2023 satellite images, CC BY 4.0); a building raised or demolished since then will be wrong. Buildings without either stay flat: about three in ten, mostly small but some large. Phones leave the small flat ones out of the wide view. Far from the camera each building is a simple box with a simple roof; phones keep it flat there. Roof shapes come from the map for only about fifty pieces. All other roofs are drawn from the outline and height: low buildings get a gable or hip roof, very large low ones a shallow gable; tall buildings, courtyards and irregular outlines stay flat. The Assembly is drawn from its mapped parts and photographs, not a survey. Old shophouse rows are shown on streets named by The Star (2024, 2026) and Wikipedia: Main Bazaar, Carpenter, India, Gambier, Ewe Hai, Bishopgate, China, Upper China and Padungan. Their outlines are mapped and their heights choose two or three storeys; the division into shops, the facades and the colours (Sanzo Wada, plate 246) are drawn. It is a choice by street, not a heritage register. Missing buildings and errors are possible. Buildings are not occupancy, exposed population or measured flood depth. Pan and zoom to explore; select a building for its original source. The existing river and drainage layers provide separate evidence.'},
  ms:{tools:'Alat',layers:'Lapisan peta',open:'Bandar 3D',back:'Kembali ke 2D',assembly:'DUN Sarawak',go:'DUN',bazaar:'Pasar Lama',rows:'Deretan rumah kedai lama',
    idle:'Terokai tempat dalam 3D, atau buka Lapisan peta untuk sungai, saliran dan sumber.',busy:'Menyediakan bangunan dipetakan…',sharp:'Menajamkan gambar permukaan…',
    zoom:'Zum lebih dekat untuk melihat bangunan. Lapisan bandar dimuatkan mengikut kawasan kejiranan.',empty:'Tiada tapak dipetakan dalam paparan ini. Ini tidak membuktikan tiada bangunan.',
    error:'Sebahagian data bangunan tidak tersedia. Cuba 3D semula atau gunakan 2D; lapisan peta lain masih berfungsi.',
    count:'bahagian dipetakan',date:'Data',footprints:'Dimensi yang tidak diketahui dipaparkan sebagai tapak rata.',city:'Ketinggian: anggaran satelit, 2023. Bentuk rata tiada ketinggian. Bumbung dilukis.',
    roofMapped:'Bentuk bumbung daripada peta',roofDrawn:'Bumbung dilukis, bukan diukur',
    selected:'Bangunan',source:'Sumber asal',
    dun:'DUN: bentuk daripada peta, butiran dilukis daripada gambar.',old:'Deretan lama: garis luar dipetakan, ketinggian dianggarkan; kedai, bumbung dan warna dilukis.',manifest:'Liputan dan kaedah',about:'Tentang model bandar ini',
    evidence:'Tapak bangunan Overture/OSM bertarikh memberi konteks geografi. Jika peta merekodkan ketinggian, nilai itu digunakan. Ketinggian lain ialah anggaran daripada Google Open Buildings 2.5D (imej satelit 2023, CC BY 4.0); bangunan yang dibina atau dirobohkan selepas itu akan tersilap. Bangunan tanpa kedua-duanya kekal rata: kira-kira tiga daripada sepuluh, kebanyakannya kecil tetapi ada yang besar. Telefon tidak memaparkan yang kecil dan rata dalam paparan jauh. Dari jauh, setiap bangunan ialah kotak dengan bumbung ringkas; telefon memaparkannya rata. Bentuk bumbung daripada peta hanya untuk kira-kira lima puluh bahagian. Bumbung lain dilukis mengikut garis luar dan ketinggian: bangunan rendah diberi bumbung gable atau limas, yang sangat besar dan rendah diberi gable landai; bangunan tinggi, berhalaman dalam atau berbentuk tidak sekata kekal rata. DUN dilukis daripada bahagian yang dipetakan dan gambar, bukan ukur tanah. Deretan rumah kedai lama dipaparkan di jalan yang dinamakan oleh The Star (2024, 2026) dan Wikipedia: Main Bazaar, Carpenter, India, Gambier, Ewe Hai, Bishopgate, China, Upper China dan Padungan. Garis luarnya daripada peta dan ketinggian menentukan dua atau tiga tingkat; pembahagian kedai, muka bangunan dan warna (Sanzo Wada, plat 246) dilukis. Pilihan ini mengikut jalan, bukan daftar warisan. Bangunan mungkin tiada atau mengandungi ralat. Model tidak menunjukkan penghunian, penduduk terdedah atau kedalaman banjir yang diukur. Gerakkan dan zum peta; pilih bangunan untuk sumber asal. Lapisan sungai dan saliran sedia ada ialah bukti berasingan.'},
  zh:{tools:'工具',layers:'地图图层',open:'探索3D城市',back:'返回2D',assembly:'砂拉越州议会',go:'州议会',bazaar:'老巴刹',rows:'老店屋排屋',
    idle:'以3D探索地点，或打开地图图层查看河流、排水和来源。',busy:'正在准备已绘制建筑…',sharp:'正在加载更清晰的地面影像…',
    zoom:'请放大查看建筑。城市图层按街区加载。',empty:'当前视野没有已绘制轮廓。这不代表没有建筑。',
    error:'部分建筑数据暂不可用。请重试3D或使用2D；其他地图图层仍可使用。',
    count:'个已绘制分片',date:'数据',footprints:'尺寸未知的建筑显示为平面轮廓。',city:'高度：2023年卫星估算。平面轮廓表示无高度数据。屋顶为绘制。',
    roofMapped:'屋顶形状来自地图',roofDrawn:'屋顶为绘制，并非测量',
    selected:'建筑',source:'原始来源',
    dun:'州议会：轮廓来自地图，细节依照片绘制。',old:'老店屋：轮廓来自地图，高度为估算；店铺、屋顶和颜色为绘制。',manifest:'覆盖与方法',about:'关于此城市模型',
    evidence:'有日期的Overture/OSM建筑轮廓提供地理背景。地图记录了高度时采用该高度。其他高度为Google Open Buildings 2.5D的估算值（2023年卫星影像，CC BY 4.0）；此后新建或拆除的建筑会有误差。两者都没有的建筑保持平面：约占三成，多数较小，也有一些大型建筑。手机的远景不显示其中较小的。远处的建筑以带简单屋顶的方块显示；手机上则为平顶。只有约五十个分片的屋顶形状来自地图。其余屋顶按轮廓和高度绘制：低层建筑为双坡或四坡顶，特别大的低层建筑为缓双坡顶；高层、带内院或轮廓不规则的建筑保持平顶。州议会依据地图轮廓和照片绘制，并非测量成果。老店屋按《The Star》（2024、2026年）和维基百科所列街道显示：Main Bazaar、Carpenter、India、Gambier、Ewe Hai、Bishopgate、China、Upper China和Padungan。轮廓来自地图，高度决定两层或三层；店铺分界、立面和颜色（和田三造第246号配色）为绘制。这是按街道选取，并非文物名录。可能有遗漏或错误。建筑模型不代表入住情况、受灾人口或实测洪水深度。移动及放大地图探索，选择建筑查看原始来源。现有河流及排水图层提供独立证据。'}
};
export { COPY as REGIONAL_COPY };

// A separate collection shares Cesium's depth buffer; never touches viewer.entities.
export function setupRegionalBuildings({getViewer,getDimension,setDimension,getLang,getGround=()=>null}) {
  const heightAt=(lon,lat)=>getGround()?.heightAt(lon,lat)||0;
  const $=id=>document.getElementById(id),button=$('regionalBuildings'),assembly=$('assemblyFocus'),bazaar=$('bazaarFocus');
  if(!button||!assembly)return null;
  const cache=new TileCache(),primitives=new Map(),metaById=new Map();
  let enabled=false,manifest=null,active=null,generation=0,state='idle',count=0,destination='',handler=null,activation=null,activatedAt=0;
  let overview=null,overviewLoad=null,sharp=false;const drawn=new Map();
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
    button.disabled=false;assembly.disabled=!!activation;if(bazaar){bazaar.disabled=!!activation;bazaar.textContent=text.bazaar;}
    button.setAttribute('aria-pressed',String(visible));
    $('viewToolsLabel').textContent=text.tools;$('mapOptionsLabel').textContent=text.layers;assembly.textContent=window.innerWidth<=720?text.go:text.assembly;assembly.title=text.assembly;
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
      // The city file is still on its way: zooming would not help.
      :state==='zoom'?(overviewLoad&&!overview?text.busy:text.zoom)
      :state==='empty'?text.empty
      :sharp?text.sharp
      :`${(overview?overview.shown:count).toLocaleString()} ${text.count} · ${text.date} ${manifest?.release||'—'}. ${overview?text.city:text.footprints}`;
    if(destination==='assembly'&&visible&&overview?.landmark==='ready')status.textContent=text.dun;
    const eye=visible&&state==='ready'&&!sharp&&destination!=='assembly'&&getViewer()?.camera?.positionCartographic;
    if(eye&&overview?.heritageNear?.(eye.longitude*180/Math.PI,eye.latitude*180/Math.PI,eye.height))status.textContent=text.old;
    status.hidden=!status.textContent;
    $('regionalAttribution').hidden=!visible;
  }
  // A tile's boxes step aside only once its exact footprints are on screen.
  function dropTile(key){
    for(const suffix of ['/walls','/roofs','/footprints']){const p=primitives.get(key+suffix);if(p){p.collection.remove(p.primitive);primitives.delete(key+suffix);}}
    for(const id of drawn.get(key)||[])metaById.delete(id);
    drawn.delete(key);overview?.showTile(key,true);
  }
  function settle(){
    if(!overview||!enabled)return;
    let waiting=false;
    for(const key of drawn.keys()){
      const ready=['/walls','/roofs','/footprints'].every(suffix=>primitives.get(key+suffix)?.primitive.ready!==false);
      overview.showTile(key,!ready);waiting||=!ready;
    }
    if(waiting)getViewer().scene.requestRender();
  }
  function loadOverview(){
    const C=window.Cesium;
    if(overview||overviewLoad||!C.Model?.fromGltfAsync)return;
    const scene=getViewer().scene,controller=new AbortController();
    overviewLoad=createOverview({C,scene,manifest,base:'./data/buildings/',signal:controller.signal,ground:heightAt,
      // Without its model the Assembly is drawn from its mapped parts instead.
      onLandmark:()=>{if(overview){clear();refresh();}render();}}).then(async made=>{
      overview=made;overview.visible=enabled&&getDimension()==='3d';scene.postRender.addEventListener(settle);
      clear();refresh();render();await made.loaded;
    }).catch(e=>{overviewLoad=null;render();console.warn('City overview unavailable:',e.message);});
  }
  function clear(){for(const key of [...drawn.keys()])overview?.showTile(key,true);drawn.clear();if(overview)overview.visible=enabled&&getDimension()==='3d';
    for(const {collection,primitive} of primitives.values())collection.remove(primitive);primitives.clear();metaById.clear();count=0;$('regionalSelection').hidden=true;}
  function cancel(){generation++;active?.abort();active=null;}
  function cancelActivation(){activation?.abort();activation=null;}
  async function getManifest(signal){checkAbort(signal);if(manifest)return manifest;
      const raw=await readText('manifest.json',signal,15000);
      const parsed=validateRegionManifest(JSON.parse(raw));checkAbort(signal);
      manifest=parsed;
      // Names the same sources as manifest.attribution, once each, so it fits one line.
      $('regionalAttribution').textContent='© OpenStreetMap contributors, Overture Maps Foundation · Google Open Buildings + 2.5D (CC BY 4.0) · Microsoft ML Buildings';
      return manifest;
  }
  // The roof is its own flat-shaded mesh sharing the building's id, so a tap on it selects the building.
  function roofInstance(C, id, roof, origin, z, hex) {
    const triangles = [...roof.slopes, ...roof.ends], positions = new Float64Array(triangles.length * 9), normals = new Float32Array(triangles.length * 9);
    triangles.forEach((t, n) => {
      const p = t.map(([x, y, h]) => C.Cartesian3.fromDegrees(origin.lon + x / origin.kx, origin.lat + y / origin.ky, z + h));
      const u = [p[1].x - p[0].x, p[1].y - p[0].y, p[1].z - p[0].z], v = [p[2].x - p[0].x, p[2].y - p[0].y, p[2].z - p[0].z];
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...m) || 1;
      p.forEach((q, i) => { positions.set([q.x, q.y, q.z], n * 9 + i * 3); normals.set([m[0] / len, m[1] / len, m[2] / len], n * 9 + i * 3); });
    });
    return new C.GeometryInstance({
      id,
      geometry: new C.Geometry({
        attributes: {
          position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: positions }),
          normal: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.FLOAT, componentsPerAttribute: 3, values: normals }),
        },
        primitiveType: C.PrimitiveType.TRIANGLES,
        boundingSphere: C.BoundingSphere.fromVertices(positions),
      }),
      attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(hex)) },
    });
  }
  function addTile(key, fc) {
    const C = window.Cesium;
    const scene = getViewer().scene;
    const onGround = scene.groundPrimitives && C.GroundPrimitive?.isSupported(scene);
    const walls = [];
    const roofs = [];
    const footprints = [];
    const hierarchy = rings => new C.PolygonHierarchy(
      C.Cartesian3.fromDegreesArray(rings[0].slice(0, -1).flat()),
      rings.slice(1).map(ring => new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(ring.slice(0, -1).flat()))),
    );
    const ids = [];
    for (const [index, feature] of fc.features.entries()) {
      if (overview && overview.landmark !== 'failed' && feature.properties.buildingId === ASSEMBLY.buildingId) continue;
      if (overview?.isHeritage?.(key, index)) continue;
      const known = buildingDimensions(feature.properties);
      const satelliteHeight = overview && known.top === null ? overview.height(key, index) : null;
      const properties = { ...feature.properties, ...(satelliteHeight ? { satelliteHeight } : {}) };
      const id = 'regional:' + feature.id;
      const base = known.wallTop === null ? 0 : known.base, wallTop = known.wallTop ?? satelliteHeight;
      const hasWalls = wallTop !== null;
      const ring = feature.geometry.coordinates[0], ground = heightAt(...ring[0]);
      const floor = ground && base === 0 ? Math.min(...ring.map(p => heightAt(...p))) - 1 : ground + base;
      ids.push(id);
      let roof = null, origin = null;
      if (hasWalls) {
        const lon0 = ring[0][0], lat0 = ring[0][1], kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110575;
        origin = { lon: lon0, lat: lat0, kx, ky };
        roof = roofFor({
          ring: ring.map(([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * ky]), holes: feature.geometry.coordinates.length - 1,
          shape: feature.properties.roofShape, top: known.top ?? satelliteHeight, base, mappedRise: known.roof,
          part: feature.properties.kind === 'building-part',
        });
        // A mapped roof height with no shape still only sets the eave, as before.
        if (!roof.slopes.length && known.roof !== null) roof.eave = wallTop;
        if (roof.slopes.length) roofs.push(roofInstance(C, id, roof, origin, ground + roof.eave, PITCHED));
        properties.roofDrawn = roof.slopes.length ? (roof.mapped ? 'mapped' : 'drawn') : null;
      }
      const instance = new C.GeometryInstance({
        id,
        geometry: new C.PolygonGeometry({
          polygonHierarchy: hierarchy(feature.geometry.coordinates),
          ...(hasWalls ? { height: floor, extrudedHeight: ground + roof.eave } : {}),
          vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT,
        }),
        attributes: {
          color: C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(hasWalls ? (overview ? '#bdb7ab' : '#d5d2ca') : overview ? '#a8a294' : '#aab9bd')),
        },
      });
      (hasWalls ? walls : footprints).push(instance);
      metaById.set(id, properties);
    }

    drawn.set(key, ids);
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
    add('/roofs', roofs, false, false);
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
      if(overview&&!boundsOverride){
        // The boxes already cover the city; footprints are for the few blocks in front of a low camera.
        const canvas=v.scene.canvas,p=v.camera.positionCartographic.height<4000
          ?v.camera.pickEllipsoid(new C.Cartesian2(canvas.clientWidth/2,canvas.clientHeight*.6),v.scene.globe.ellipsoid):null;
        if(!p){clear();state='ready';render();v.scene.requestRender();return;}
        const ll=C.Cartographic.fromCartesian(p),lon=C.Math.toDegrees(ll.longitude),lat=C.Math.toDegrees(ll.latitude);
        boundsOverride={south:lat-.006,north:lat+.006,west:lon-.006,east:lon+.006};
      }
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
      if(!overview)clear();
      if(!bounds||keys===null){state='zoom';render();v.scene.requestRender();return;}
      const wanted=new Map(manifest.tiles.map(t=>[t.key,t]));
      const pending=(keys||[]).filter(k=>wanted.has(k));
      if(pending.reduce((n,k)=>n+wanted.get(k).bytes,0)>16*1024*1024){state='zoom';render();v.scene.requestRender();return;}
      state='busy';render();const results=[];
      await Promise.all(Array.from({length:4},async()=>{while(pending.length){checkAbort(controller.signal);const key=pending.shift(),meta=wanted.get(key);let item=cache.get(key);
        if(!item){const fc=await fetchTile(meta,controller.signal);checkAbort(controller.signal);cache.put(key,fc,meta.bytes);item={data:fc};}
        // Decode complete tiles for cache reuse, draw only geometry intersecting
        // this viewport. Dense neighbours must not inflate the visible budget.
        const features=overview?item.data.features:item.data.features.filter(f=>{
          const ring=f.geometry.coordinates[0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
          return Math.max(...xs)>=bounds.west&&Math.min(...xs)<=bounds.east&&Math.max(...ys)>=bounds.south&&Math.min(...ys)<=bounds.north;
        });
        results.push([key,{type:'FeatureCollection',features}]);
      }}));
      if(ticket!==generation||!enabled||getDimension()!=='3d')return;
      if(overview){
        for(const key of [...drawn.keys()])if(!keys.includes(key))dropTile(key);
        for(const [key,fc] of results)if(!drawn.has(key))addTile(key,fc);
        state='ready';render();v.scene.requestRender();return;
      }
      if(results.reduce((n,[,fc])=>n+fc.features.length,0)>12000){state='zoom';render();v.scene.requestRender();return;}
      for(const [key,fc] of results){addTile(key,fc);count+=fc.features.length;}
      state=count?'ready':'empty';render();v.scene.requestRender();
    }catch(e){if(ticket!==generation)return;controller.abort();clear();state='error';render();console.warn('Regional buildings unavailable:',e.message);getViewer()?.scene.requestRender();}
    finally{if(ticket===generation)active=null;}
  }
  function inspect(event){if(!enabled)return;const hit=getViewer().scene.pick(event.position);
    if(hit?.id==='heritage'){const node=$('regionalSelection');node.replaceChildren();node.hidden=false;node.textContent=`${c().rows}. ${c().old}`;return;}
    const p=hit?.id==='assembly'?{buildingId:ASSEMBLY.buildingId,height:83.39,heightSource:'overture-height',roofHeight:37.41,sourceUrl:'https://www.openstreetmap.org/way/1357531465'}:metaById.get(hit?.id),node=$('regionalSelection');node.replaceChildren();node.hidden=!p;if(!p)return;
    const text=c(),description=document.createElement('span'),link=document.createElement('a');
    const name=p.buildingId===ASSEMBLY.buildingId?text.assembly:(p.name||text.selected);
    const roofNote=p.roofDrawn?` · ${p.roofDrawn==='mapped'?text.roofMapped:text.roofDrawn}`:'';
    description.textContent=`${name} · ${buildingDimensionDescription(p, getLang())}${roofNote}. `;
    link.textContent=text.source;link.href=p.sourceUrl;link.target='_blank';link.rel='noopener';node.append(description,link);
  }
  async function activate(target='',{keepScroll=false,keepCamera=false}={}){
    // A second click while loading means "take me back", unless it is the tail
    // of a double-click.
    if(activation){
      if(target||Date.now()-activatedAt<800)return;
      cancelActivation();enabled=false;state='idle';cancel();clear();await setDimension('2d');render();return;
    }
    activatedAt=Date.now();
    if(enabled&&getDimension()==='3d'&&!target){enabled=false;cancel();clear();await setDimension('2d');render();return;}
    const operation=new AbortController();activation=operation;state='busy';render();
    try{await setDimension('3d');checkAbort(operation.signal);const v=getViewer(),C=window.Cesium;if(!v||getDimension()!=='3d')throw Error('3D unavailable');
      await getManifest(operation.signal);checkAbort(operation.signal);
      if(getDimension()!=='3d')return;
      enabled=true;if(overview){overview.visible=true;overview.retry();}loadOverview();state='busy';destination=target;document.dispatchEvent(new Event('regional-buildings-active'));
      if(!handler){handler=new C.ScreenSpaceEventHandler(v.scene.canvas);handler.setInputAction(inspect,C.ScreenSpaceEventType.LEFT_CLICK);v.camera.moveStart.addEventListener(cancel);v.camera.moveEnd.addEventListener(()=>{
        // A note belongs to the view it describes.
        const spot=destination==='bazaar'?BAZAAR:ASSEMBLY;
        if(destination&&Date.now()-activatedAt>2000&&C.Cartesian3.distance(v.camera.positionWC,C.Cartesian3.fromDegrees(spot.lon,spot.lat))>(destination==='bazaar'?900:2000))destination='';
        return refresh();});}
      // A local-scale camera gives useful neighbourhood detail immediately.
      // City: low over the river, the Assembly in the middle and Gunung Santubong on the horizon behind it.
      // Assembly: from the river, the side everybody photographs.
      // Old Bazaar: over the waterfront, looking down on Main Bazaar and the streets behind it.
      const isAssembly=target==='assembly',tall=window.innerHeight>window.innerWidth;
      const {lon,lat}=isAssembly?ASSEMBLY:target==='bazaar'?BAZAAR:{lon:110.3475,lat:1.561};
      const [heading,pitch,range]=isAssembly?[12,tall?-21:-14,330]:target==='bazaar'?[215,tall?-34:-24,tall?270:240]:[-4,tall?-25:-16,1900];
      // Pre-compute a ~1 km box around the target so the post-fly refresh
      // can draw the neighbourhood even when the camera is still mid-flight
      // (reduced motion + duration:0 fires `complete` synchronously).
      const d=0.005;
      const initialBounds={south:lat-d,north:lat+d,west:lon-d,east:lon+d};
      if(keepCamera)refresh();else v.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(lon,lat,heightAt(lon,lat)+(isAssembly?38:0)),100),{offset:new C.HeadingPitchRange(C.Math.toRadians(heading),C.Math.toRadians(pitch),range),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.7,complete:()=>refresh(initialBounds)});
      // Reopening the page in 3D must not scroll past the flood headline.
      if(!keepScroll)document.querySelector('.map-panel')?.scrollIntoView({block:'start',behavior:'instant'});render();
    }catch(e){if(!operation.signal.aborted){state='error';enabled=false;await setDimension('2d');render();console.warn('Regional activation failed:',e.message);}}
    finally{if(activation===operation){activation=null;render();}}
  }
  button.addEventListener('click',()=>activate());assembly.addEventListener('click',()=>activate('assembly'));bazaar?.addEventListener('click',()=>activate('bazaar'));
  document.addEventListener('operator-language',()=>{render();$('regionalSelection').hidden=true;});
  document.addEventListener('pilot-buildings-active',()=>{enabled=false;cancelActivation();cancel();clear();render();});
  document.addEventListener('pilot-buildings-hidden',()=>activate('',{keepScroll:true,keepCamera:true}));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const tools=$('viewTools');if(tools.open){tools.open=false;tools.querySelector('summary').focus();}}});
  let resizeTimer;
  window.addEventListener?.('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refresh,150);});
  render();
  return {sharpening(on){if(on!==sharp){sharp=on;render();}},show(options){if(getDimension()!=='3d')return activate('',options);},dimensionChanged(){if(getDimension()!=='3d'){cancelActivation();cancel();clear();}else if(enabled&&!activation)refresh();render();}};
}
