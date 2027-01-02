import test from 'node:test';import assert from 'node:assert/strict';
import {deriveGrid,projectUTM,inverseUTM,LEGACY_REGION,KANKARIA_CENTRE} from './grid.js';
import {assetURL,selectPair,bandGrid} from './acquire.js';
const dateA='2026-12-02',dateB='2026-12-27',g=deriveGrid({region:'Jamnagar public landmark',latitude:22.47,longitude:70.057});
test('legacy grid preserved exactly without credentials or coordinates',()=>{const a=deriveGrid({region:LEGACY_REGION});assert.deepEqual(a.bboxMeters,[253600,2545680,254600,2546680]);assert.equal(a.epsg,32643)});
test('UTM northern forward/inverse benchmark and India-region square alignment',()=>{assert.deepEqual(projectUTM(0,75,43),[500000,0]);assert.equal(g.epsg,32642);assert.equal(g.bboxMeters[2]-g.bboxMeters[0],1000);assert.ok(g.bboxMeters.every(n=>n%20===0));const [x,y]=projectUTM(22.47,70.057,42),[lon,lat]=inverseUTM(x,y,42);assert.ok(Math.abs(lat-22.47)<1e-6);assert.ok(Math.abs(lon-70.057)<1e-6);assert.ok(Math.abs(g.center.latitude-22.47)<.00015);assert.ok(Math.abs(g.center.longitude-70.057)<.00015);assert.ok(g.wgsBbox[0]<70.057&&g.wgsBbox[2]>70.057)});
test('missing, invalid, string coordinates and zone-edge square rejected',()=>{for(const s of [{region:'Home'},{latitude:22.47},{latitude:'22.47',longitude:70.057},{latitude:0,longitude:70},{latitude:22.47,longitude:72}])assert.throws(()=>deriveGrid(s))});
const base='https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a';
const bands={blue:'B02',green:'B03',red:'B04',nir:'B08',scl:'SCL'};
function item(date,tile='42QXX',shift=0){const id='S2A_T'+tile+'_'+date.replaceAll('-','')+'T054210_L2A',zone=Number(tile.slice(0,2)),band=tile[2],square=tile.slice(3),e=g.bboxMeters[0]-20000+shift,n=g.bboxMeters[3]+20000;
return {id,collection:'sentinel-2-c1-l2a',properties:{datetime:date+'T05:42:10Z','mgrs:utm_zone':zone,'mgrs:latitude_band':band,'mgrs:grid_square':square,'proj:epsg':32600+zone},bbox:[g.wgsBbox[0]-.1,g.wgsBbox[1]-.1,g.wgsBbox[2]+.1,g.wgsBbox[3]+.1],geometry:{type:'Polygon',coordinates:[[[g.wgsBbox[0]-.1,g.wgsBbox[1]-.1],[g.wgsBbox[2]+.1,g.wgsBbox[1]-.1],[g.wgsBbox[2]+.1,g.wgsBbox[3]+.1],[g.wgsBbox[0]-.1,g.wgsBbox[3]+.1],[g.wgsBbox[0]-.1,g.wgsBbox[1]-.1]]]},assets:Object.fromEntries(Object.entries(bands).map(([key,b])=>{const p=key==='scl'?20:10;return [key,{href:base+'/'+tile.slice(0,2)+'/'+band+'/'+square+'/'+date.slice(0,4)+'/'+date.slice(5,7)+'/'+id+'/'+b+'.tif','proj:shape':[109800/p,109800/p],'proj:transform':[p,0,e,0,-p,n],'raster:bands':[{nodata:0,data_type:key==='scl'?'uint8':'uint16',spatial_resolution:p,scale:.0001,offset:-.1}]}]}))};}
const cat=(...features)=>({features});
test('generic common tile pair selected; mismatched tile/grid and ambiguity fail before raster read',()=>{const a=item(dateA),b=item(dateB);assert.deepEqual(selectPair([cat(a,item(dateA,'42QXY')),cat(b)],[dateA,dateB],g),[a,b]);assert.equal(assetURL(a.assets.green,a.id,dateA,'green'),a.assets.green.href);assert.throws(()=>selectPair([cat(a),cat(item(dateB,'42QXY'))],[dateA,dateB],g));assert.throws(()=>selectPair([cat(a),cat(item(dateB,'42QXX',20))],[dateA,dateB],g));assert.throws(()=>selectPair([cat(a,a),cat(b)],[dateA,dateB],g));assert.throws(()=>assetURL({href:a.assets.green.href.replace('/42/Q/XX/','/43/Q/BF/')},a.id,dateA,'green'));const partial=item(dateB,'42QXX',40000);assert.throws(()=>selectPair([cat(a),cat(partial)],[dateA,dateB],g))});

test('bounding rectangle alone cannot authorize a scene whose polygon misses the AOI',()=>{const a=item(dateA),b=item(dateB);b.geometry.coordinates[0][1][0]=g.wgsBbox[0];b.geometry.coordinates[0][2][0]=g.wgsBbox[0];assert.throws(()=>selectPair([cat(a),cat(b)],[dateA,dateB],g));const missing=item(dateB);delete missing.geometry;assert.throws(()=>selectPair([cat(a),cat(missing)],[dateA,dateB],g))});

test('exact width enum, legacy default, and expanded Kankaria centre preserved',()=>{
 const legacy=deriveGrid({region:LEGACY_REGION});
 assert.equal(legacy.widthKm,1);assert.equal(legacy.nativeSize,100);assert.equal(legacy.sclSize,50);
 for(const bad of [0,2,4,6,1.5,'3',null,NaN,Infinity])assert.throws(()=>deriveGrid({region:LEGACY_REGION,widthKm:bad}));
 for(const widthKm of [1,3,5]){
  const a=deriveGrid({region:KANKARIA_CENTRE,widthKm});
  assert.equal(a.widthMeters,widthKm*1000);assert.equal(a.nativeSize,widthKm*100);assert.equal(a.sclSize,widthKm*50);
  assert.deepEqual(a.bboxMeters,[254100-widthKm*500,2546180-widthKm*500,254100+widthKm*500,2546180+widthKm*500]);
  assert.ok(a.bboxMeters.every(n=>n%20===0));assert.equal(a.epsg,32643);
  if(widthKm===1)assert.deepEqual(a.wgsBbox,legacy.wgsBbox);
  else assert.ok(a.wgsBbox[0]<legacy.wgsBbox[0]&&a.wgsBbox[1]<legacy.wgsBbox[1]&&a.wgsBbox[2]>legacy.wgsBbox[2]&&a.wgsBbox[3]>legacy.wgsBbox[3]);
 }
});
test('3/5km windows stay aligned and same-tile, no automatic smaller-window fallback',()=>{
 const a=item(dateA),b=item(dateB);
 for(const widthKm of [1,3,5]){
  const grid=deriveGrid({region:'Jamnagar public landmark',latitude:22.47,longitude:70.057,widthKm});
  assert.deepEqual(selectPair([cat(a),cat(b)],[dateA,dateB],grid),[a,b]);
  assert.ok(grid.bboxMeters.every(n=>n%20===0));
  for(const key of Object.keys(bands)){
   const win=bandGrid(a,key,grid).win;const n=widthKm*(key==='scl'?50:100);
   assert.equal(win[2]-win[0],n);assert.equal(win[3]-win[1],n);
  }
 }
 const original=deriveGrid({region:'Jamnagar public landmark',latitude:22.47,longitude:70.057});
 const bigger=deriveGrid({region:'Jamnagar public landmark',latitude:22.47,longitude:70.057,widthKm:5});
 const tight=item(dateB);tight.geometry.coordinates=[[[original.wgsBbox[0]-.001,original.wgsBbox[1]-.001],[original.wgsBbox[2]+.001,original.wgsBbox[1]-.001],[original.wgsBbox[2]+.001,original.wgsBbox[3]+.001],[original.wgsBbox[0]-.001,original.wgsBbox[3]+.001],[original.wgsBbox[0]-.001,original.wgsBbox[1]-.001]]];
 assert.deepEqual(selectPair([cat(a),cat(tight)],[dateA,dateB],original),[a,tight]);assert.throws(()=>selectPair([cat(a),cat(tight)],[dateA,dateB],bigger));
 const nearEdge={region:'Public border of zone',latitude:22.47,longitude:71.989};assert.doesNotThrow(()=>deriveGrid({...nearEdge,widthKm:1}));assert.throws(()=>deriveGrid({...nearEdge,widthKm:5}));
});
