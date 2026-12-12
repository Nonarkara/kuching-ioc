import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {REGION,tilesForBounds,tileBounds,TileCache,validateRegionManifest} from '../public/building-tiles.js';
import {validateBuildingAsset} from '../public/building-geometry.js';
import {setupRegionalBuildings,REGIONAL_COPY} from '../public/regional-buildings.js';
const root=new URL('../public/data/buildings/greater-kuching/',import.meta.url);
test('regional controls, empty/error states and evidence have complete language parity',()=>{
  const keys=Object.keys(REGIONAL_COPY.en).sort();
  for(const lang of ['en','ms','zh']){assert.deepEqual(Object.keys(REGIONAL_COPY[lang]).sort(),keys);for(const value of Object.values(REGIONAL_COPY[lang]))assert.ok(typeof value==='string'&&value.length);}
});
test('tile coverage is bounded, exact at seams and zoom-limited, not silently truncated',()=>{
  const tiles=tilesForBounds(REGION);assert.equal(tiles.length,696);assert.equal(new Set(tiles).size,696);
  const b=tileBounds(13214,8120);assert.deepEqual(tilesForBounds(b),['14/13214/8120']);
  assert.equal(tileBounds(13213,8120).east,b.west);assert.equal(tileBounds(13214,8119).south,b.north);
  assert.equal(tilesForBounds(REGION,14,25),null);
  assert.deepEqual(tilesForBounds({south:3,north:4,west:1,east:2}),[]);
  assert.deepEqual(tilesForBounds({south:NaN,north:4,west:1,east:2}),[]);
});
test('cache obeys byte and entry limits with LRU and real fetch age',()=>{
  const cache=new TileCache(10,2);cache.put('a',{},4);cache.put('b',{},4);cache.get('a');cache.put('c',{},4);
  assert.equal(cache.get('b'),undefined);assert.ok(cache.get('a').fetchedAt<=Date.now());
  cache.put('a',{updated:true},8);assert.equal(cache.bytes,8);assert.equal(cache.items.size,1);
  cache.put('huge',{},11);assert.equal(cache.get('huge'),undefined);
});
test('entire regional extract reconciles hashes, clipping, height provenance and unique IDs',async()=>{
  const m=validateRegionManifest(JSON.parse(await readFile(new URL('manifest.json',root))));
  assert.equal(m.missingTiles.length,0);assert.equal(m.rejectedGeometry.length,0);
  const ids=new Set(),heightCounts={};let count=0,dunParts=0;
  for(const tile of m.tiles){const raw=await readFile(new URL(tile.key+'.json',root)),fc=JSON.parse(raw);
    assert.equal(raw.length,tile.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),tile.sha256);
    assert.equal(fc.features.length,tile.featureCount);
    if(fc.features.length)validateBuildingAsset(fc,{...tile,crs:'EPSG:4326'});
    for(const f of fc.features){const p=f.properties;ids.add(p.buildingId);count++;heightCounts[p.heightSource]=(heightCounts[p.heightSource]||0)+1;
      for(const ring of f.geometry.coordinates)for(const [lon,lat] of ring){assert.ok(lon>=tile.bounds.west-0.000001&&lon<=tile.bounds.east+0.000001);assert.ok(lat>=tile.bounds.south-0.000001&&lat<=tile.bounds.north+0.000001);}
      if(p.buildingId==='2325b16f-1f4f-4564-8825-6496ad586310'){assert.equal(p.kind,'building-part');dunParts++;assert.match(p.sourceUrl,/openstreetmap.org\/way\//);}
    }
  }
  assert.equal(ids.size,m.uniqueBuildings);assert.equal(count,m.fragmentCount);assert.deepEqual(heightCounts,m.heightCounts);assert.ok(dunParts>=10);
});
test('manifest rejects unsafe paths, duplicate tiles and unrealistic budgets',async()=>{
  const m=JSON.parse(await readFile(new URL('manifest.json',root)));
  for(const modify of [m=>m.tiles[0].key='../secret',m=>m.tiles.push(m.tiles[0]),m=>m.tiles[0].bytes=1e9,m=>m.zoom=2]){
    const bad=structuredClone(m);modify(bad);assert.throws(()=>validateRegionManifest(bad));
  }
});
test('regional loader preserves operational entities, reuses cache and toggles back to 2D',async t=>{
  const old={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,matchMedia:globalThis.matchMedia};t.after(()=>Object.assign(globalThis,old));
  const nodes=new Map(),events={};
  const make=()=>({textContent:'',hidden:false,events:{},children:[],setAttribute(k,v){this[k]=v;},addEventListener(k,v){this.events[k]=v;},replaceChildren(){this.children=[];},append(...c){this.children.push(...c);}});
  for(const id of ['regionalBuildings','assemblyFocus','regionalStatus','viewToolsLabel','mapOptionsLabel','regionalAttribution','regionalSelection','regionalEvidenceTitle','regionalEvidenceText','regionalManifest'])nodes.set(id,make());
  globalThis.document={getElementById:k=>nodes.get(k),createElement:make,addEventListener:(k,f)=>events[k]=f,dispatchEvent(){},querySelector:()=>null};
  globalThis.matchMedia=()=>({matches:true});
  const event=()=>({addEventListener(fn){this.fn=fn;}}),prim=[],ground=[];let operationalClears=0,dim='2d',pickedId,inspect;
  const camera={moveStart:event(),moveEnd:event(),flyToBoundingSphere(_,options){setTimeout(options.complete,0);},pickEllipsoid:p=>({longitude:110.347+p.x*.000001,latitude:1.561+p.y*.000001})};
  const viewer={camera,entities:{removeAll(){operationalClears++;}},scene:{canvas:{clientWidth:100,clientHeight:100},globe:{ellipsoid:{}},requestRender(){},primitives:{add:p=>{prim.push(p);return p;},remove:p=>prim.splice(prim.indexOf(p),1)}}};
  viewer.scene.groundPrimitives={add:p=>{ground.push(p);return p;},remove:p=>ground.splice(ground.indexOf(p),1)};
  viewer.scene.pick=()=>({id:pickedId});
  const C={Math:{toDegrees:n=>n,toRadians:n=>n},Cartesian2:class{constructor(x,y){this.x=x;this.y=y;}},Cartographic:{fromCartesian:x=>x},Cartesian3:{fromDegrees:()=>({}),fromDegreesArray:x=>x,fromDegreesArrayHeights:x=>x},
    BoundingSphere:class{},HeadingPitchRange:class{},ScreenSpaceEventHandler:class{setInputAction(fn){inspect=fn;}},ScreenSpaceEventType:{LEFT_CLICK:1},
    PolygonHierarchy:class{},GeometryInstance:class{constructor(o){Object.assign(this,o);}},PolygonGeometry:class{constructor(o){Object.assign(this,o);}},
    Primitive:class{constructor(o){Object.assign(this,o);}},GroundPrimitive:class{static isSupported(){return true;}constructor(o){Object.assign(this,o);}},
    PerInstanceColorAppearance:class{static VERTEX_FORMAT={};},ColorGeometryInstanceAttribute:{fromColor:x=>x},Color:{fromCssColorString:x=>x}};
  globalThis.window={Cesium:C};let requests=0;
  globalThis.fetch=async url=>{requests++;const raw=await readFile(new URL(url.includes('manifest')?'manifest.json':url.split('greater-kuching/')[1].split('?')[0],root));return{ok:true,text:async()=>raw.toString()};};
  const api=setupRegionalBuildings({getViewer:()=>viewer,getDimension:()=>dim,setDimension:async d=>{dim=d;},getLang:()=> 'en'});
  nodes.get('regionalBuildings').events.click();
  // Wait for the first activation to settle into the loaded state.
  let start=Date.now();while((dim!=='3d'||!/mapped pieces/.test(nodes.get('regionalStatus').textContent))&&Date.now()-start<5000)await new Promise(r=>setTimeout(r,50));
  if(camera.moveEnd?.fn)await camera.moveEnd.fn();
  assert.equal(dim,'3d');assert.ok(ground.length);assert.equal(operationalClears,0);assert.match(nodes.get('regionalStatus').textContent,/mapped pieces/);
  const flat=ground.flatMap(p=>p.geometryInstances);
  assert.ok(flat.every(item=>item.geometry.extrudedHeight===undefined));
  pickedId=flat[0].id;
  inspect({position:{}});
  assert.match(nodes.get('regionalSelection').children[0].textContent,/Flat footprint/);
  const initialRequests=requests;if(camera.moveEnd?.fn)await camera.moveEnd.fn();assert.equal(requests,initialRequests,'Tiles are reused from bounded cache');
  nodes.get('regionalBuildings').events.click();
  // Toggling off is synchronous via setDimension('2d').
  start=Date.now();while(dim!=='2d'&&Date.now()-start<2000)await new Promise(r=>setTimeout(r,50));
  assert.equal(dim,'2d');assert.equal(prim.length,0);assert.equal(ground.length,0);
  nodes.get('assemblyFocus').events.click();
  start=Date.now();while(!/mapped pieces/.test(nodes.get('regionalStatus').textContent)&&Date.now()-start<5000)await new Promise(r=>setTimeout(r,50));
  assert.equal(dim,'3d');
  const assembly=prim.flatMap(p=>p.geometryInstances).find(item=>Math.abs(item.geometry.extrudedHeight-45.98)<1e-6);
  assert.ok(assembly,'Assembly walls use the tagged top minus tagged roof height');
  assert.equal(assembly.geometry.perPositionHeight,undefined,'No invented roof apex');
  pickedId=assembly.id;
  inspect({position:{}});
  assert.match(nodes.get('regionalSelection').children[0].textContent,/Sarawak Assembly · Source height 83.39 m · Tagged roof height 37.41 m/);
  await nodes.get('regionalBuildings').events.click();
  assert.equal(prim.length,0);assert.equal(ground.length,0);
});
test('regional loader refuses to strand the user in 3D when the manifest 5xxs',async t=>{
  // Standalone activation, all fetches 5xx — must not strand the user in 3D.
  const old={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,matchMedia:globalThis.matchMedia};
  t.after(()=>Object.assign(globalThis,old));
  const nodes=new Map();
  const make=()=>({textContent:'',hidden:false,events:{},children:[],disabled:false,
    setAttribute(k,v){this[k]=v;},addEventListener(k,v){this.events[k]=v;},
    replaceChildren(){this.children=[];},append(...c){this.children.push(...c);}});
  for(const id of ['regionalBuildings','assemblyFocus','regionalStatus','viewToolsLabel','mapOptionsLabel','regionalAttribution','regionalSelection','regionalEvidenceTitle','regionalEvidenceText','regionalManifest'])nodes.set(id,make());
  globalThis.document={getElementById:k=>nodes.get(k),createElement:make,addEventListener:(k,f)=>events[k]=f,dispatchEvent(){},querySelector:()=>null};
  const events={};
  globalThis.matchMedia=()=>({matches:true});
  const event=()=>({addEventListener(fn){this.fn=fn;}});
  const camera={moveStart:event(),moveEnd:event(),flyToBoundingSphere(){},pickEllipsoid:()=>null};
  const viewer={camera,entities:{removeAll(){}},scene:{canvas:{clientWidth:100,clientHeight:100},globe:{ellipsoid:{}},requestRender(){},primitives:{add:p=>p,remove:p=>{}}}};
  const C={Math:{toDegrees:n=>n,toRadians:n=>n},Cartesian2:class{constructor(){};},Cartographic:{fromCartesian:x=>x},Cartesian3:{fromDegrees:()=>({}),fromDegreesArray:x=>x,fromDegreesArrayHeights:x=>x},
    BoundingSphere:class{},HeadingPitchRange:class{},ScreenSpaceEventHandler:class{setInputAction(){}},ScreenSpaceEventType:{LEFT_CLICK:1},
    PolygonHierarchy:class{},GeometryInstance:class{constructor(o){Object.assign(this,o);}},PolygonGeometry:class{},Primitive:class{},PerInstanceColorAppearance:class{static VERTEX_FORMAT={};},ColorGeometryInstanceAttribute:{fromColor:x=>x},Color:{fromCssColorString:x=>x}};
  globalThis.window={Cesium:C};
  globalThis.fetch=async()=>({ok:false,status:503});
  let dim='2d';
  setupRegionalBuildings({getViewer:()=>viewer,getDimension:()=>dim,setDimension:async d=>{dim=d;},getLang:()=> 'en'});
  nodes.get('regionalBuildings').events.click();
  const start=Date.now();
  while((dim!=='2d'||!/unavailable/.test(nodes.get('regionalStatus').textContent))&&Date.now()-start<3000)await new Promise(r=>setTimeout(r,50));
  assert.equal(dim,'2d','user returns to 2D after manifest keeps 5xx-ing');
  assert.match(nodes.get('regionalStatus').textContent,/unavailable/);
});
test('map-first shell retains maps, disclosures, manual and compact non-shrinking controls',async()=>{
  const html=await readFile(new URL('../public/index.template.html',import.meta.url),'utf8'),css=await readFile(new URL('../public/reading.css',import.meta.url),'utf8');
  for(const id of ['viewTools','viewToolsBody','mapCanvas','map3d','regionalBuildings','assemblyFocus','regionalStatus','regionalEvidence','wardCategoryBar','buildingsToggle'])assert.ok(html.includes(`id="${id}"`));
  assert.match(css,/\.masthead\s*\{[^}]*min-height:48px/);
  assert.match(css,/\.map-panel\s*\{ order:0/);
  assert.match(css,/\.view-tools button[^}]*min-height:44px/);
  const guide=await readFile(new URL('../public/operator-guide.js',import.meta.url),'utf8');assert.match(guide,/getElementById\('viewToolsBody'\)/);
});
test('regional loader retries one transient manifest 502 and releases activation controls',async t=>{
  // The user pointed out: "A loading timeout recovered on retry." This test
  // guarantees the recovery is automatic, not manual. The first manifest
  // response 5xx's, the second succeeds.
  const old={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,matchMedia:globalThis.matchMedia};
  t.after(()=>Object.assign(globalThis,old));
  const nodes=new Map(),events={};
  const make=()=>({textContent:'',hidden:false,events:{},children:[],disabled:false,
    setAttribute(k,v){this[k]=v;},addEventListener(k,v){this.events[k]=v;},
    replaceChildren(){this.children=[];},append(...c){this.children.push(...c);}});
  for(const id of ['regionalBuildings','assemblyFocus','regionalStatus','viewToolsLabel','mapOptionsLabel','regionalAttribution','regionalSelection','regionalEvidenceTitle','regionalEvidenceText','regionalManifest'])nodes.set(id,make());
  globalThis.document={getElementById:k=>nodes.get(k),createElement:make,addEventListener:(k,f)=>events[k]=f,dispatchEvent(){},querySelector:()=>null};
  globalThis.matchMedia=()=>({matches:true});
  const event=()=>({addEventListener(fn){this.fn=fn;}});
  // The mock camera fires its complete callback so refresh() actually runs.
  const camera={moveStart:event(),moveEnd:event(),flyToBoundingSphere(_,opts){if(opts?.complete)setTimeout(opts.complete,0);},pickEllipsoid:p=>({longitude:110.347+p.x*.000001,latitude:1.561+p.y*.000001})};
  const viewer={camera,entities:{removeAll(){}},scene:{canvas:{clientWidth:100,clientHeight:100},globe:{ellipsoid:{}},requestRender(){},primitives:{add:p=>p,remove:p=>{}}}};
  const C={Math:{toDegrees:n=>n,toRadians:n=>n},Cartesian2:class{constructor(x,y){this.x=x;this.y=y;}},Cartographic:{fromCartesian:x=>x},Cartesian3:{fromDegrees:()=>({}),fromDegreesArray:x=>x,fromDegreesArrayHeights:x=>x},
    BoundingSphere:class{},HeadingPitchRange:class{},ScreenSpaceEventHandler:class{setInputAction(){}},ScreenSpaceEventType:{LEFT_CLICK:1},
    PolygonHierarchy:class{},GeometryInstance:class{constructor(o){Object.assign(this,o);}},PolygonGeometry:class{},Primitive:class{},PerInstanceColorAppearance:class{static VERTEX_FORMAT={};},ColorGeometryInstanceAttribute:{fromColor:x=>x},Color:{fromCssColorString:x=>x}};
  globalThis.window={Cesium:C};
  let dim='2d',manifestAttempts=0;
  const manifestRaw=await readFile(new URL('manifest.json',root));
  // Tiles are cached on first disk read so a single test session doesn't
  // hammer the FS, but each fetch still goes through fetchTile's validation.
  const tileCache=new Map();
  globalThis.fetch=async url=>{
    const isManifest=url.includes('manifest');
    if(isManifest){manifestAttempts++;if(manifestAttempts===1)return{ok:false,status:502};
      return{ok:true,text:async()=>manifestRaw.toString()};}
    const key=url.split('greater-kuching/')[1].split('?')[0];
    if(!tileCache.has(key)){
      try{tileCache.set(key,(await readFile(new URL(key,root))).toString());}
      catch{return{ok:false,status:404};}
    }
    return{ok:true,text:async()=>tileCache.get(key)};
  };
  setupRegionalBuildings({getViewer:()=>viewer,getDimension:()=>dim,setDimension:async d=>{dim=d;},getLang:()=> 'en'});
  nodes.get('regionalBuildings').events.click();
  // Activation is async (manifest retry, camera fly, refresh, tile fetches).
  // Poll for the success state or fail after 8s.
  const start=Date.now();
  while((dim!=='3d'||!/mapped pieces/.test(nodes.get('regionalStatus').textContent))&&Date.now()-start<8000)await new Promise(r=>setTimeout(r,50));
  // The button must release so a real user can recover after a transient 5xx.
  assert.equal(nodes.get('regionalBuildings').disabled,false,'button must not stay disabled after success');
  assert.ok(manifestAttempts>=2,'manifest retried after 502');
  assert.match(nodes.get('regionalStatus').textContent,/mapped pieces/,'successful retry shows real count');
  assert.equal(dim,'3d');
});
// Activation, partial-globe viewports and cancellation are exercised through
// the real loader with deferred requests in regional-loader.test.mjs.
