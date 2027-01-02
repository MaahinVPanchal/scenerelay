// SceneRelay-specific policy around the reviewed Agent Customs v1.5.4 guard.
import {checkPartnerReply} from "./vendor/agent-customs/locks.js";
import {ActionBridgeClient,sameOriginAsset} from "./runtime/action-transport.js";
import {getApproved} from "./site-actions.js";
export const PEER_BASE="https://ngominhtam1998.github.io/quakeshield-desk";
export const PEER_NAME="quakeshield_desk", PEER_URL=PEER_BASE+"/"+PEER_NAME, ACTION="get_air_wildfire_aqi", BRIDGE=PEER_BASE+"/bridge/action-bridge.html";
let guard;
export function getGuard(){if(!guard)throw Error("Agent Customs is not ready; no partner contacted.");return guard;}
export function scopeTicket(scope=getApproved(),readCurrent=getApproved){
 if(!scope||typeof readCurrent!=="function"||JSON.stringify(readCurrent())!==JSON.stringify(scope)||!Number.isFinite(scope.peerCoordinates?.lat)||!Number.isFinite(scope.peerCoordinates?.lon))throw Error("Review and approve a public research scope first; no peer contacted.");
 formatScenePeerRequest(scope.peerCoordinates);
 return Object.defineProperties({used:false},{snapshot:{value:JSON.stringify(scope),enumerable:true},coordinates:{value:Object.freeze({lat:scope.peerCoordinates.lat,lon:scope.peerCoordinates.lon}),enumerable:true},readCurrent:{value:readCurrent}});
}
// The consent card displays at most 140 characters. Never send hidden text.
export const PEER_REQUEST_MAX_LENGTH=140;
export function formatScenePeerRequest(coordinates){
 const {lat,lon}=coordinates||{};
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat< -90||lat>90||lon< -180||lon>180||Number(lat.toFixed(1))!==lat||Number(lon.toFixed(1))!==lon)throw Error("Only approved coarse public coordinates are permitted.");
 const text=`Read current public air quality at lat ${lat}, lon ${lon}. Only get_air_wildfire_aqi. Return sourced facts; no advice.`;
 if(text.length>PEER_REQUEST_MAX_LENGTH)throw Error("Partner request exceeds consent-card limit; no peer contacted.");
 return text;
}
export function assertCurrent(ticket){if(!ticket||typeof ticket.readCurrent!=="function"||JSON.stringify(ticket.readCurrent())!==ticket.snapshot)throw Error("Research scope changed; no peer read sent. Review the new scope.");}
export function assertAction(payload,ticket){
 assertCurrent(ticket);const a=payload?.args;
 if(payload?.name!==ACTION||!a||Object.keys(a).sort().join(",")!=="lat,lon"||a.lat!==ticket.coordinates.lat||a.lon!==ticket.coordinates.lon||Object.keys(payload.slyData||{}).length||ticket.used)throw Error("SceneRelay permits one read of the exact reviewed coarse coordinates only; no private context or writes.");
}
export function projectTelemetry(result,ticket){
 const c=result.privacyCell,source=new URL(result.sourceUrl);
 if(source.protocol!=="https:"||source.hostname!=="air-quality-api.open-meteo.com"||source.pathname!=="/v1/air-quality"||source.searchParams.get("latitude")!==String(ticket.coordinates.lat)||source.searchParams.get("longitude")!==String(ticket.coordinates.lon)||source.username||source.password||c?.coarseLat!==ticket.coordinates.lat||c?.coarseLon!==ticket.coordinates.lon||result.source!=="Open-Meteo Air Quality API")throw Error("Telemetry does not match the exact reviewed region/source.");
 const when=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z?$/.test(x)?x:null;
 const number=x=>Number.isFinite(x)?x:null;
 if(!when(result.fetchedAt)||!when(result.observedAt)||(!Number.isFinite(result.usAqi)&&!Number.isFinite(result.pm25)))throw Error("Invalid observation timestamps or values.");
 return {source:result.source,sourceUrl:`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${ticket.coordinates.lat}&longitude=${ticket.coordinates.lon}&current=us_aqi,pm2_5,pm10,carbon_monoxide`,fetchedAt:when(result.fetchedAt),observedAt:when(result.observedAt),privacyCell:{coarseLat:c.coarseLat,coarseLon:c.coarseLon,precisionKm:number(c.precisionKm)},usAqi:number(result.usAqi),pm25:number(result.pm25),pm10:number(result.pm10),carbonMonoxide:number(result.carbonMonoxide),tier:["Good","Moderate","Unhealthy for Sensitive Groups","Unhealthy","Very Unhealthy","Hazardous"].includes(result.tier)?result.tier:null};
}
export function scopedBridge(ticket,onExecute=()=>{}){
 return class extends ActionBridgeClient{
  constructor(url,brand){if(url!==BRIDGE)throw Error("Unexpected peer bridge address; no connection made.");super(url,brand);}
  async request(type,payload={}){
   assertCurrent(ticket);
   if(type==="catalog"){const list=await super.request(type,payload);if(!Array.isArray(list))throw Error("Invalid peer catalog");const selected=list.filter(x=>x.name===ACTION&&x.effect==="read"&&x.availability==="bridge"&&!(x.slyData?.reads||[]).length&&!(x.slyData?.writes||[]).length);if(selected.length!==1)throw Error("Expected public read-only action not available");return selected;}
   if(type!=="execute")throw Error("Unsupported peer message");
   assertAction(payload,ticket);ticket.used=true;onExecute(payload.requestId);
   const result=await super.request(type,payload);
   const check=checkPartnerReply(result,{host:new URL(PEER_BASE).host,partnerBase:PEER_BASE,strict:true});if(!check.ok)throw Error("Agent Customs quarantined the peer action result: "+check.reason);
   const source=new URL(result?.sourceUrl||"");if(source.protocol!=="https:"||source.hostname!=="air-quality-api.open-meteo.com"||(result?.usAqi==null&&result?.pm25==null))throw Error("No usable sourced telemetry");
   return projectTelemetry(check.sanitizedResult,ticket);
  }
 };
}
export function installSceneCustoms(engine,installCustomsGuard){
 if(typeof installCustomsGuard!=="function")throw Error("Guard installer missing; refuse partner calls.");
 // Fail closed on all other peers and on coded/MCP tools, even if a peer changes its network.
 const compile=engine._compile.bind(engine);
 engine._compile=async(base,manifest,entry,opts={})=>{
  if(!opts.isTop){if(base!==PEER_BASE||entry?.name!==PEER_NAME||manifest?.linking?.protocol!=="nsdeploy-link/v1"||manifest?.actions?.version!==1||sameOriginAsset(base,manifest.actions.bridge)!==BRIDGE||manifest.coded_tools?.bundle||sameOriginAsset(base,entry.hocon)!==PEER_BASE+"/quakeshield_desk.network.json")throw Error("Peer publication outside SceneRelay approved read boundary; refused.");}
  return compile(base,manifest,entry,opts);
 };
 // All native peer calls use the same coarse public scope as the direct route.
 let ticket=null;
 engine.scenePeerPolicy={prepare(url,source){if(url!==PEER_URL||source!==engine.top.base)throw Error("Unapproved partner hop");ticket=scopeTicket();return formatScenePeerRequest(ticket.coordinates);},verify(){assertCurrent(ticket);},client(){assertCurrent(ticket);return scopedBridge(ticket);}};
 engine.resolveMcp=async()=>{throw Error("External MCP is not enabled in SceneRelay.");};
 const oldResolve=engine.resolveRemote.bind(engine);
 engine.resolveRemote=async(ref,...args)=>{if(!engine.__agentCustoms)throw Error("Agent Customs is not installed; partner blocked.");if(ref!==PEER_URL)throw Error("Unapproved peer address");engine.scenePeerPolicy.verify();engine.registry.cache.clear();engine.actions.remoteLoads?.clear();for(const [id,e] of engine.actions.entries)if(e.base===PEER_BASE)engine.actions.entries.delete(id);return oldResolve(ref,...args);};
 guard=installCustomsGuard(engine,{strict:true,strictRecalls:true,semanticJudge:false,onReport(report){const el=document.querySelector("#customs-status");if(el)el.textContent=`Agent Customs: ${report.verdict.code} / ${report.guard.decision}. Rule-based inspection is not a safety guarantee.`;},onLock(event){const el=document.querySelector("#customs-status");if(el)el.textContent=`Agent Customs lock ${event.lock}: ${event.kind}. Request or reply blocked.`;}});
 return guard;
}
