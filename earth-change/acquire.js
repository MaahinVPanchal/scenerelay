import {validateChange,classifyPair} from './core.js';
import {deriveGrid,LEGACY_REGION} from './grid.js';
const STAC='https://earth-search.aws.element84.com/v1/search';
const COG='https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com';
const collection='sentinel-2-c1-l2a', bands={blue:'B02',green:'B03',red:'B04',nir:'B08',scl:'SCL'};
const budgetLimit=24*1024*1024, requestLimit=160, maxRange=2*1024*1024;
const opt=(signal)=>({credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal});
const legacyGrid=()=>deriveGrid({region:LEGACY_REGION});
function tileFor(id,date){
 const m=/^S2[ABC]_T(\d{2})([C-HJ-NP-X])([A-HJ-NP-Z]{2})_(\d{8})T\d{6}_L2A$/.exec(id??'');
 if(!m||m[4]!==date.replaceAll('-',''))throw Error('Unexpected Collection 1 item identifier.');
 return {zone:Number(m[1]),zoneText:m[1],band:m[2],square:m[3],tile:m[1]+m[2]+m[3]};
}
export function assetURL(asset,id,date,key){const u=new URL(asset?.href),t=tileFor(id,date);if(!Object.hasOwn(bands,key))throw Error('Unsupported band.');const expected=`/${collection}/${t.zoneText}/${t.band}/${t.square}/${date.slice(0,4)}/${Number(date.slice(5,7))}/${id}/${bands[key]}.tif`;if(u.origin!==COG||u.pathname!==expected||u.search||u.hash||u.username||u.password)throw Error('Unexpected public raster asset path; refusing download.');return u.href}
export function bandGrid(scene,key,grid){
 const asset=scene.assets?.[key],px=key==='scl'?20:10,shape=109800/px,rb=asset?.['raster:bands']?.[0],tf=asset?.['proj:transform'];
 if(!rb||rb.nodata!==0||rb.data_type!==(key==='scl'?'uint8':'uint16')||rb.spatial_resolution!==px||key!=='scl'&&(rb.scale!==0.0001||rb.offset!==-0.1)||JSON.stringify(asset?.['proj:shape'])!==JSON.stringify([shape,shape])||!Array.isArray(tf)||tf.length!==6||tf[0]!==px||tf[1]!==0||tf[3]!==0||tf[4]!==-px||!Number.isSafeInteger(tf[2])||!Number.isSafeInteger(tf[5])||tf[2]%20||tf[5]%20)throw Error('Unverified Collection 1 band grid or calibration.');
 const epsg=asset['proj:epsg']??scene.properties?.['proj:epsg'];if(epsg!==undefined&&epsg!==grid.epsg)throw Error('STAC projection mismatch.');
 const code=asset['proj:code']??scene.properties?.['proj:code'];if(code!==undefined&&code!=='EPSG:'+grid.epsg)throw Error('STAC projection mismatch.');
 const [left,bottom,right,top]=grid.bboxMeters,origin=[tf[2],tf[5]],win=[(left-origin[0])/px,(origin[1]-top)/px,(right-origin[0])/px,(origin[1]-bottom)/px];
 if(!win.every(Number.isInteger)||win[0]<0||win[1]<0||win[2]>shape||win[3]>shape||win[2]-win[0]!==grid.widthMeters/px||win[3]-win[1]!==grid.widthMeters/px)throw Error('Unaligned or partially covered approved pixel window.');
 return {px,shape,origin,win};
}
// Conservative: the outward-rounded geographic envelope must lie inside one
// footprint polygon, not merely the STAC bbox. Reject holes/boundary crossings.
function coversEnvelope(geometry,w){
 const corners=[[w[0],w[1]],[w[2],w[1]],[w[2],w[3]],[w[0],w[3]]], valid=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
 const polygons=geometry?.type==='Polygon'?[geometry.coordinates]:geometry?.type==='MultiPolygon'?geometry.coordinates:[];
 if(!Array.isArray(polygons)||polygons.length>50)return false;
 const inside=(p,ring)=>{let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes};
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const intersects=(a,b,c,d)=>Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
 const inRect=p=>p[0]>=w[0]&&p[0]<=w[2]&&p[1]>=w[1]&&p[1]<=w[3];
 return polygons.some(poly=>Array.isArray(poly)&&poly.length>0&&poly.length<100&&poly.every(r=>Array.isArray(r)&&r.length>=4&&r.length<20000&&r.every(valid))&&corners.every(p=>inside(p,poly[0])&&!poly.slice(1).some(r=>inside(p,r)))&&!poly.some(r=>r.some((a,i)=>inRect(a)||corners.some((c,j)=>intersects(a,r[(i+1)%r.length],c,corners[(j+1)%4])))));
}
function candidates(json,date,grid){
 if(!Array.isArray(json?.features)||json.features.length>30||(json.links?.some(l=>l.rel==='next')&&(json.numberMatched!==json.features.length||json.numberReturned!==json.features.length)))throw Error('Unbounded or invalid catalog response.');
 return json.features.filter(s=>{
  if(s.collection!==collection||s.properties?.datetime?.slice(0,10)!==date)return false;
  let t;try{t=tileFor(s.id,date)}catch{return false}
  if(t.zone!==grid.zone||s.properties?.['mgrs:utm_zone']!==t.zone||s.properties?.['mgrs:grid_square']!==t.square||grid.legacy&&t.tile!=='43QBF')return false;
  const band=s.properties?.['mgrs:latitude_band'];if(band!==undefined&&band!==t.band)return false;
  const w=grid.wgsBbox;if(!Array.isArray(s.bbox)||s.bbox.length!==4||!s.bbox.every(Number.isFinite)||s.bbox[0]>w[0]||s.bbox[1]>w[1]||s.bbox[2]<w[2]||s.bbox[3]<w[3])return false;
  return true;
 });
}
export function selectScene(json,date,grid=legacyGrid()){const choices=candidates(json,date,grid);if(choices.length!==1)throw Error(`${date}: expected one exact compatible Sentinel-2 acquisition; found ${choices.length}. Choose a different date.`);return choices[0]}
export function selectPair(catalogs,dates,grid){
 const lists=catalogs.map((c,i)=>candidates(c,dates[i],grid)),pairs=[];
 for(const first of lists[0])for(const second of lists[1]){
  if(tileFor(first.id,dates[0]).tile!==tileFor(second.id,dates[1]).tile||![first,second].every(s=>coversEnvelope(s.geometry,grid.wgsBbox)))continue;
  try{
   const signatures=[first,second].map((s,i)=>Object.keys(bands).map(k=>{assetURL(s.assets?.[k],s.id,dates[i],k);return bandGrid(s,k,grid)}));
   if(JSON.stringify(signatures[0])!==JSON.stringify(signatures[1]))continue;
   if(signatures.some(arr=>arr.some(v=>JSON.stringify(v.origin)!==JSON.stringify(arr[0].origin))))continue;
   pairs.push([first,second]);
  }catch{continue}
 }
 if(pairs.length!==1)throw Error(`Expected one common same-tile, aligned, fully covering Collection 1 scene pair; found ${pairs.length}. Choose other exact dates or a nearby public place. No raster read performed.`);
 return pairs[0];
}
async function catalog(date,grid,signal){const url=STAC+'?'+new URLSearchParams({collections:collection,bbox:grid.wgsBbox.join(','),datetime:`${date}T00:00:00Z/${date}T23:59:59Z`,limit:'20'});const r=await fetch(url,opt(signal));if(!r.ok)throw Error('Earth Search catalog HTTP '+r.status);const reader=r.body.getReader();let count=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;count+=value.byteLength;if(count>2*1024*1024){await reader.cancel();throw Error('Catalog exceeds bounded response size.')}parts.push(value)}const bytes=new Uint8Array(count);let i=0;for(const part of parts){bytes.set(part,i);i+=part.length}return {json:JSON.parse(new TextDecoder().decode(bytes)),query:url}}
export function rangeBounds(header){const m=/^bytes=(\d+)-(\d+)$/.exec(header??'');if(!m)throw Error('Only one explicit byte range is allowed');const start=Number(m[1]),end=Number(m[2]);if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<start||end-start+1>maxRange)throw Error('Raster range exceeds bounded request size');return {start,end,size:end-start+1}}
export function verifyRange(response,bounds){const m=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range')??'');if(response.status!==206)throw Error('Expected HTTP 206; no full-file fallback.');if(!m){if(response.headers.get('Content-Range')!==null||Number(response.headers.get('Content-Length'))!==bounds.size)throw Error('Range header unavailable and byte size cannot be verified.');return bounds.size;}const start=+m[1],end=+m[2],total=+m[3];if(start!==bounds.start||end!==Math.min(bounds.end,total-1)||end<start||!Number.isSafeInteger(total)||total>1024*1024*1024)throw Error('Unexpected byte range');return end-start+1}
async function rangeRead(url,headers,signal,budget){try{const range=new Headers(headers).get('Range'),b=rangeBounds(range);if(++budget.requests>requestLimit||budget.reserved+b.size>budgetLimit)throw Error('Raster request budget exceeded. No partial scientific result; retry with a smaller explicitly reviewed square or other dates.');budget.reserved+=b.size;const r=await fetch(url,{...opt(signal),headers:{Range:range}});let len;try{len=verifyRange(r,b)}catch(e){await r.body?.cancel();throw e};const reader=r.body.getReader(),arr=new Uint8Array(len);let at=0;while(true){const {value,done}=await reader.read();if(done)break;if(at+value.byteLength>len){await reader.cancel();throw Error('Range body exceeds Content-Range')}arr.set(value,at);at+=value.byteLength}if(at!==len)throw Error('Truncated raster byte range');budget.bytes+=at;if(r.headers.get('Content-Range')===null)budget.unexposedHeaders++;return {ok:true,status:206,getHeader:name=>r.headers.get(name),getData:async()=>arr.buffer}}catch(e){budget.lastError=String(e?.message||e).slice(0,180);throw e;}}
async function loadBand(scene,date,key,grid,signal,budget){const asset=scene.assets?.[key],url=assetURL(asset,scene.id,date,key);const fetchUrl="https://s3.us-west-2.amazonaws.com/e84-earth-search-sentinel-data"+new URL(url).pathname;const {px,shape,origin,win}=bandGrid(scene,key,grid);
 const t=await globalThis.GeoTIFF.fromCustomClient({request:({headers,signal:inner})=>rangeRead(fetchUrl,headers,inner?AbortSignal.any([signal,inner]):signal,budget)},{allowFullFile:false,maxRanges:0,blockSize:65536,cacheSize:12},signal);const image=await t.getImage(0);const decodedOrigin=image.getOrigin(),res=image.getResolution(),geo=image.getGeoKeys();if(image.getWidth()!==shape||image.getHeight()!==shape||decodedOrigin[0]!==origin[0]||decodedOrigin[1]!==origin[1]||res[0]!==px||res[1]!==-px||geo.ProjectedCSTypeGeoKey!==grid.epsg||image.getSamplesPerPixel()!==1)throw Error('Decoded raster georeferencing disagrees with STAC.');const arr=await image.readRasters({window:win,samples:[0],interleave:true,signal});if(!(arr instanceof (key==='scl'?Uint8Array:Uint16Array))||arr.length!==(grid.widthMeters/px)**2)throw Error('Unexpected native raster samples.');const digest=await crypto.subtle.digest('SHA-256',new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength));return {array:arr,evidence:{url,fetchedUrl:fetchUrl,window:win,resolution: px,scale:key==='scl'?1:.0001,offset:key==='scl'?0:-.1,sha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}};
}
export async function acquireChange(raw,{signal=AbortSignal.timeout(150000),progress=()=>{}}={}){const scope=validateChange(raw),grid=deriveGrid(scope);if(!globalThis.GeoTIFF?.fromCustomClient)throw Error('Pinned local GeoTIFF decoder unavailable.');const budget={requests:0,reserved:0,bytes:0,unexposedHeaders:0};const dates=[scope.firstDate,scope.secondDate],scenes=[],pixels=[],catalogs=[];for(const date of dates){progress(`Discovering exact ${date} Collection 1 scene`);catalogs.push(await catalog(date,grid,signal))}const selected=selectPair(catalogs.map(c=>c.json),dates,grid);for(let i=0;i<2;i++){const date=dates[i];const item=selected[i],query=catalogs[i].query;const s={id:item.id,datetime:item.properties.datetime,sceneCloudPercent:item.properties['eo:cloud_cover']??null,stacQuery:query,stacItem:`https://earth-search.aws.element84.com/v1/collections/${collection}/items/${item.id}`,assets:{}};const d={};for(const key of Object.keys(bands)){progress(`Reading ${date} ${bands[key]} (bounded public window)`);let r;budget.lastError=null;try{r=await loadBand(item,date,key,grid,signal,budget)}catch(e){throw Error(`${date} ${key}: ${(budget.lastError||String(e.message||e)).replace(/[.]+$/,'')}. Bounded read stopped after ${budget.requests} range attempts and ${budget.bytes} received bytes; no comparison calculated.`)}d[key]=r.array;s.assets[key]=r.evidence;}scenes.push(s);pixels.push(d)}progress('Computing common-valid mask, true-color previews and the reviewed spectral index locally');const computed=classifyPair(...pixels,scope.analysis,grid.widthKm);return {...computed,evidence:{status:computed.metrics.adequate?'computed':'insufficient-coverage',retrievedAt:new Date().toISOString(),scope,grid:{crs:'EPSG:'+grid.epsg,bboxMeters:grid.bboxMeters,wgsBbox:grid.wgsBbox,center:grid.center,pixelSizeMeters:10,widthKm:grid.widthKm,shape:[grid.nativeSize,grid.nativeSize],sclShape:[grid.sclSize,grid.sclSize]},collection,scenes,transport:{rangeRequests:budget.requests,rangeBytes:budget.bytes,maxBytes:budgetLimit,fullFileFallback:false,contentRangeNotExposed:budget.unexposedHeaders,rangeValidation:'HTTP206 and exact body length enforced; where CORS does not expose Content-Range, requested interval cannot be independently inspected in browser; no synthetic header.'},metrics:computed.metrics,display:computed.display,limitations:['True-color RGB: B04/B03/B02 same shared pooled 2–98 percentile stretch across both dates on identical common-valid RGB observations, or fixed 0–0.3 reference. Same gamma across dates; gray means invalid/unavailable. Display only, no change to quantitative values. Not a raw photograph.','The selected NDWI or NDVI formula uses calibrated Collection 1 bands at native 10m, scale 0.0001, offset −0.1; aligned 20m SCL nearest, classes 4/5/6 only; both dates must have nonnegative non-nodata reflectance and positive denominator.','A threshold crossing is not measured physical water extent, flood, building/land change or causal evidence; no ground truth, two dates, and SCL may miss clouds/shadows.']}}}
