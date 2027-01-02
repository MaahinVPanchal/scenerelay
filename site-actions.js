import {CHANGE_SCHEMA,stageEarthChange,getEarthResult} from "./earth-change/core.js";
import {listSnapshotObservations,querySnapshot} from "./inventory.js";
import {DEFAULT_SCOPE,SCOPE_SCHEMA,validateScope} from "./scope.js";
let draft=validateScope(DEFAULT_SCOPE),approved=null,activeResult=null,generation=0,cityRequest=null;
const schema={type:"object",properties:{},additionalProperties:false};
const strip=s=>({regionLabel:s.regionLabel,latitude:s.latitude,longitude:s.longitude,radiusKm:s.radiusKm,maxCloudCover:s.maxCloudCover,startDate:s.startDate,endDate:s.endDate});
function changed(){if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("scene-scope-changed"))}
export function stageScope(raw){draft=validateScope(raw);cityRequest=null;approved=null;activeResult=null;generation++;changed();return {draft,approved:false,message:"Staged locally. No requests sent. Review and approve the visible research scope."}}
export function getDraft(){return structuredClone(draft)}
export function getCityRequest(){return cityRequest?structuredClone(cityRequest):null}
export function stageCityRequest(raw){const cityQuery=String(raw.cityQuery||'').trim();if(!cityQuery||cityQuery.length>80||!/^[\p{L}\p{M}\s.,'’()-]+$/u.test(cityQuery))throw Error('Enter a public city/region name only.');const v=validateScope({...DEFAULT_SCOPE,radiusKm:raw.radiusKm,maxCloudCover:raw.maxCloudCover,startDate:raw.startDate,endDate:raw.endDate});cityRequest={cityQuery,radiusKm:v.radiusKm,maxCloudCover:v.maxCloudCover,startDate:v.startDate,endDate:v.endDate};approved=null;activeResult=null;generation++;changed();return {cityRequest,approved:false,message:'City request staged. Select a verified match before approval. No outbound request.'}}
export function getApproved(){return approved?structuredClone(approved):null}
export function clearApproval(){approved=null;activeResult=null;generation++;changed();}
export function approveScope(raw){draft=validateScope(raw);cityRequest=null;approved=structuredClone(draft);activeResult=null;generation++;changed();return getApproved()}
async function read(label,url,parse){const fetchedAt=new Date().toISOString();try{const r=await fetch(url,{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("HTTP "+r.status);return {label,sourceUrl:url,status:r.status,fetchedAt,records:parse(await r.json())}}catch(e){return{label,sourceUrl:url,status:"unavailable",fetchedAt,error:e.message}}}
function utcEnd(d){return new Date(Date.parse(d+"T00:00:00Z")+86400000-1).toISOString()}
const cop=(b,s)=>"https://stac.dataspace.copernicus.eu/v1/search?"+new URLSearchParams({collections:"sentinel-2-l2a",bbox:b.join(","),datetime:s.startDate+"T00:00:00Z/"+utcEnd(s.endDate),limit:"5"});
const nasa=(b,s)=>"https://cmr.earthdata.nasa.gov/search/granules.json?"+new URLSearchParams({short_name:"HLSL30",version:"2.0",bounding_box:b.join(","),temporal:s.startDate+"T00:00:00Z,"+utcEnd(s.endDate),page_size:"5"});
export async function queryPublicMetadata(raw){
 const scope=validateScope(raw);
 const reads=await Promise.all(scope.boxes.flatMap(b=>[read("Copernicus Sentinel-2 L2A",cop(b,scope),j=>(j.features||[]).slice(0,5).map(f=>({id:f.id,datetime:f.properties?.datetime,sceneCloudPercent:typeof f.properties?.["eo:cloud_cover"]==="number"?f.properties["eo:cloud_cover"]:null}))),read("NASA HLS Landsat",nasa(b,scope),j=>(j.feed?.entry||[]).slice(0,5).map(f=>({id:f.title,datetime:f.time_start,sceneCloudPercent:null})))]));
 for(const result of reads){if(result.records){result.records=result.records.map(x=>({...x,matchesCloudLimit:x.sceneCloudPercent===null?null:x.sceneCloudPercent<=scope.maxCloudCover}));result.qualifyingKnownCount=result.records.filter(x=>x.matchesCloudLimit===true).length;result.unknownCloudCount=result.records.filter(x=>x.matchesCloudLimit===null).length}}
 return {scope,results:reads,limitations:["Metadata only; at most 5 records/source/bbox. Not exhaustive. Cloud threshold compares known scene-level metadata in returned records only. NASA cloud unknown remains unknown, not a qualifying match. Scene cloud is not AOI cloud or usability. A date-matched scene is not proof of conditions; no imagery analysis."]};
}
let activePending=null;
export async function searchSceneMetadata(){
 if(!approved)return {status:"not_approved",message:"Review and explicitly approve the local form first; nothing sent."};
 if(activeResult)return structuredClone(activeResult);
 if(activePending?.generation===generation)return activePending.promise;
 const myGeneration=generation,scope=strip(approved);
 const promise=queryPublicMetadata(scope).then(r=>{if(myGeneration===generation)activeResult=r;return myGeneration===generation?r:{status:"stale",message:"Scope changed; previous results discarded."}}).finally(()=>{if(activePending?.generation===myGeneration)activePending=null});
 activePending={generation:myGeneration,promise};return promise;
}
const snapshotSchema={type:"object",additionalProperties:false,properties:{maxCloudCover:{type:"number",minimum:0,maximum:100},strict:{type:"boolean"}}};
export function registerActions(actions){
 actions.register({name:"prepare_earth_change",description:"FIRST ACTION for any satellite imagery/observation comparison, before-after, NDWI/water-index and NDVI/vegetation-index or land-cover context request. Stage a public Indian city or landmark, two exact UTC dates and explicit requested widthKm (1/3/5; default 1) (NDWI water or NDVI vegetation) locally. Never guess coordinates, no catalog/raster/peer request. Human must separately select and approve a bounded 1, 3 or 5 km square; larger reads may exceed the fixed transfer cap.",effect:"write",inputSchema:CHANGE_SCHEMA,execute:stageEarthChange});
 actions.register({name:"get_earth_change_result",description:"Read the actual completed comparison evidence after the visitor explicitly approved the live reads or chose a recorded sample. No network request. Distinguish recorded replay vs live; spectral threshold indicators never prove flooding or physical water change.",effect:"read",inputSchema:schema,execute:getEarthResult});
 actions.register({name:"list_snapshot_observations",description:"Read actual local public Ahmedabad December 2026 observation snapshot (15 records); optional threshold filters known whole-scene cloud percentage only, null unknown never qualifies. Returns numbered offer and actual item/source metadata. No external request.",effect:"read",inputSchema:snapshotSchema,execute:listSnapshotObservations});
 actions.register({name:"get_scene_scope",description:"Read current locally staged research scope and approval state, without any network request.",effect:"read",inputSchema:schema,execute:()=>({draft:getDraft(),cityRequest:getCityRequest(),approved:getApproved(),resultAvailable:!!activeResult})});
 actions.register({name:"prepare_city_search",description:"Stage model-generated public city/radius/date form for human geocoding review; no network call.",effect:"write",inputSchema:{type:"object",additionalProperties:false,required:["cityQuery","radiusKm","startDate","endDate"],properties:{cityQuery:{type:"string",minLength:1,maxLength:80},radiusKm:{type:"number",minimum:1,maximum:100},maxCloudCover:{type:"number",minimum:0,maximum:100},startDate:{type:"string"},endDate:{type:"string"}}},execute:stageCityRequest});
 actions.register({name:"prepare_observation_scope",description:"Stage visitor-entered public city coordinates and dates in the local review form. No external calls. Human must review and approve before lookup.",effect:"write",inputSchema:SCOPE_SCHEMA,execute:stageScope});
 actions.register({name:"search_scene_metadata",description:"Read public catalogs for the exact currently approved local scope. No approval means no requests.",effect:"read",inputSchema:schema,execute:searchSceneMetadata});
}
export function registerPublicActions(actions){
 actions.register({name:"list_snapshot_observations",description:"Read the public Ahmedabad December 2026 metadata snapshot; optional threshold; unknown cloud excluded from threshold results. No visitor data, no external request.",effect:"read",availability:"bridge",callerOrigins:["*"],inputSchema:snapshotSchema,execute:querySnapshot});
 actions.register({name:"get_scene_scope",description:"Read the public example scope and published limits only; no visitor data.",effect:"read",availability:"bridge",callerOrigins:["*"],inputSchema:schema,execute:()=>({example:validateScope(DEFAULT_SCOPE),purpose:"Public metadata lookup",limits:"Public location, historical dates, radius 1-100km; no imagery analysis"})});
 actions.register({name:"query_public_scene_metadata",description:"Search NASA and Copernicus for public city research coordinates and dates. Visitor-approved query only; metadata read.",effect:"read",availability:"bridge",callerOrigins:["*"],inputSchema:SCOPE_SCHEMA,execute:queryPublicMetadata});
}
