// Context only: the independent read is for current sourced telemetry, not historical imagery verification.
import {getGuard,scopeTicket,scopedBridge,assertCurrent,PEER_URL,ACTION,BRIDGE,formatScenePeerRequest} from '../customs-integration.js';
import {validateData} from '../runtime/actions.js';
import {getEarthResult,getEarthRevision} from './core.js';
import {deriveGrid} from './grid.js';

const round=x=>Number(x.toFixed(1));
export function earthPeerScope(result,revision){
  if(!Number.isSafeInteger(revision)||!['computed','insufficient-coverage'].includes(result?.status)||!result.scope||!result.grid||!Array.isArray(result.scenes)||result.scenes.length!==2||!(result.transport?.rangeRequests>0)||result.transport.fullFileFallback!==false||!Number.isFinite(Date.parse(result.retrievedAt)))return null;
  // Legacy completed 1km evidence predates widthKm. An explicit unsupported/null/string
  // width is never a legacy default; compare reviewed width, derived and actual grid exactly.
  const widthKm=Object.hasOwn(result.scope,'widthKm')?result.scope.widthKm:1;
  if(![1,3,5].includes(widthKm))return null;
  let grid;try{grid=deriveGrid(result.scope)}catch{return null;}
  const side=widthKm*1000,bounds=grid.bboxMeters,reported=result.grid;
  if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]-bounds[0]!==side||bounds[3]-bounds[1]!==side||!Number.isFinite(grid.center?.latitude)||!Number.isFinite(grid.center?.longitude)||reported.pixelSizeMeters!==10)return null;
  if(Object.hasOwn(reported,'widthKm')&&reported.widthKm!==widthKm||Object.hasOwn(grid,'widthKm')&&grid.widthKm!==widthKm)return null;
  if(Object.hasOwn(reported,'shape')&&(!Array.isArray(reported.shape)||reported.shape.length!==2||reported.shape.some(x=>x!==side/10)))return null;
  if(result.grid.crs!==`EPSG:${grid.epsg}`||JSON.stringify(result.grid.bboxMeters)!==JSON.stringify(grid.bboxMeters)||JSON.stringify(result.grid.center)!==JSON.stringify(grid.center)||result.scenes.some((s,i)=>typeof s.id!=='string'||s.datetime?.slice(0,10)!==[result.scope.firstDate,result.scope.secondDate][i]))return null;
  const peerCoordinates={lat:round(grid.center.latitude),lon:round(grid.center.longitude)};
  formatScenePeerRequest(peerCoordinates);
  return {type:'earth-change-current-context',revision,retrievedAt:result.retrievedAt,region:result.scope.region,firstDate:result.scope.firstDate,secondDate:result.scope.secondDate,widthKm,grid:{crs:result.grid.crs,bboxMeters:[...grid.bboxMeters]},scenes:result.scenes.map(s=>s.id),peerCoordinates};
}
export const currentEarthPeerScope=()=>earthPeerScope(getEarthResult(),getEarthRevision());

// The test injectable guard opener is used only for isolated contract tests. The page's
// production entry always uses the already installed strict Agent Customs guard.
export function createEarthPeerReader({readCurrent=currentEarthPeerScope,openPartner=(...args)=>getGuard().openPartner(...args)}={}){
  return async ({consented,expected,signal,event=()=>{}}={})=>{
    if(consented!==true||!expected||JSON.stringify(readCurrent())!==JSON.stringify(expected))throw Error('Review a completed live comparison and approve one current context read first. No peer contacted.');
    const ticket=scopeTicket(expected,readCurrent),args={...ticket.coordinates};
    let dispatched=false,requestId;
    signal?.throwIfAborted();assertCurrent(ticket);
    event('visitor-consented',{destination:PEER_URL,scope:'One current public coarse-cell read; not historical validation',args});
    const Client=scopedBridge(ticket,id=>{requestId=id;dispatched=true;event('execute-dispatched',{requestId,action:ACTION,args,slyData:{}})});
    try{
      const partner=await openPartner(PEER_URL,{ActionBridgeClient:Client,signal});signal?.throwIfAborted();assertCurrent(ticket);
      if(partner.network!==PEER_URL||partner.bridge!==BRIDGE)throw Error('Unexpected peer network or bridge.');
      const shared=partner.actions?.filter(x=>x.name===ACTION&&x.effect==='read'&&x.availability==='bridge'&&!(x.slyData?.reads||[]).length&&!(x.slyData?.writes||[]).length)||[];
      if(shared.length!==1)throw Error('No unique public read is available.');
      validateData(shared[0].inputSchema,args);
      const inspection={verdict:partner.report?.verdict?.code,decision:partner.report?.guard?.decision,fingerprint:partner.report?.identity?.hash,network:partner.network,bridge:partner.bridge};
      if(!inspection.verdict||!inspection.decision||!inspection.fingerprint)throw Error('No verified inspection receipt; peer read not dispatched.');
      event('customs-admitted',inspection);assertCurrent(ticket);signal?.throwIfAborted();
      const payload=await partner.call(ACTION,args,{slyData:{},signal});assertCurrent(ticket);signal?.throwIfAborted();
      if(!dispatched||!ticket.used||!requestId)throw Error('No scoped bridge dispatch receipt.');
      // scopedBridge has already projected and validated the telemetry. Do not use it as HTML.
      const receipt={status:'current-context-only',requestId,action:ACTION,comparison:{region:expected.region,firstDate:expected.firstDate,secondDate:expected.secondDate,widthKm:expected.widthKm,scenes:expected.scenes},args,inspection,payload};
      event('peer-read-succeeded',receipt);return receipt;
    }catch(e){event(dispatched?'peer-read-failed-after-dispatch':'peer-not-dispatched',{error:String(e.message||e),note:'No fabricated result or automatic retry.'});throw e;}
  };
}
export const readEarthPeerContext=createEarthPeerReader();

function node(tag,text,attrs={}){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;}
export function initEarthPeerContext({mount=document.getElementById('earth-change-output')}={}){
  if(!mount||document.getElementById('earth-change-peer-context'))return;
  const root=node('section',undefined,{id:'earth-change-peer-context','aria-label':'Independent current environmental context'});
  root.style.cssText='margin:1.4rem 0;padding:1rem;border:1px solid currentColor;border-radius:.6rem;';
  const title=node('h3','Independent environmental context');title.id='earth-change-peer-title';root.append(title);
  root.append(node('p','QuakeShield Desk is an independently hosted agent. Its current public air-quality observation may provide context or highlight limitations, but it cannot confirm or invalidate historical satellite imagery, measured change, causes, or safety.'));
  const scope=node('p',undefined,{id:'earth-change-peer-scope'});root.append(scope);
  const label=node('label'),consent=node('input',undefined,{type:'checkbox',id:'earth-change-peer-consent'});label.append(consent,document.createTextNode(' Approve one read-only context observation through Agent Customs; share only the displayed coarse latitude and longitude.'));root.append(label);
  const button=node('button','Read current independent context',{type:'button',id:'earth-change-peer-run',class:'secondary'});button.style.cssText='display:block;margin:.8rem 0';root.append(button);
  const status=node('p','No current context requested.',{id:'earth-change-peer-status',role:'status','aria-live':'polite'}),summary=node('div',undefined,{id:'earth-change-peer-summary'});root.append(status,summary);
  const details=node('details'),detailsSummary=node('summary','Current context request and receipt (separate from historical evidence)'),proof=node('pre','No peer request sent.',{id:'earth-change-peer-evidence'});proof.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:260px;overflow:auto';details.append(detailsSummary,proof);root.append(details);mount.append(root);
  let expected=null,busy=false,controller=null,history=[];
  function reset(){const next=currentEarthPeerScope(); if(JSON.stringify(next)===JSON.stringify(expected))return;controller?.abort();expected=next;history=[];consent.checked=false;status.textContent='No current context requested for this comparison.';summary.replaceChildren();proof.textContent='No peer request sent.';show();}
  function show(){const c=expected?.peerCoordinates;scope.textContent=c?`Destination: QuakeShield Desk via Agent Customs. Only public coarse cell lat ${c.lat}, lon ${c.lon} (0.1°), for current telemetry. Historical comparison covers a ${expected.widthKm} km × ${expected.widthKm} km square on ${expected.firstDate} and ${expected.secondDate}.`:'Complete a live reviewed satellite comparison first. A recorded sample replay does not enable independent context.';consent.disabled=busy||!c;button.disabled=busy||!c||!consent.checked;}
  consent.addEventListener('change',show);
  button.addEventListener('click',async()=>{
    if(busy||!consent.checked||!expected||JSON.stringify(currentEarthPeerScope())!==JSON.stringify(expected))return;
    const current=expected;busy=true;controller=new AbortController();const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(90000)]);consent.checked=false;history=[];summary.replaceChildren();status.textContent='Reviewing partner network and signed recall list…';show();
    try{
      const receipt=await readEarthPeerContext({consented:true,expected:current,signal,event:(stage,data)=>{if(JSON.stringify(currentEarthPeerScope())!==JSON.stringify(current))return;history.push({at:new Date().toISOString(),stage,...data});proof.textContent=JSON.stringify(history,null,2);status.textContent=stage.replaceAll('-',' ');}});
      if(JSON.stringify(currentEarthPeerScope())!==JSON.stringify(current))return;
      const p=receipt.payload;summary.append(node('p',`Independent current observation: ${p.source}; reported observation time ${p.observedAt}; US AQI ${p.usAqi??'unknown'}; PM2.5 ${p.pm25??'unknown'}. This is current telemetry, not evidence of conditions on either historical acquisition date.`),node('a','Original current source',{href:p.sourceUrl,target:'_blank',rel:'noopener noreferrer'}));
    }catch(e){if(JSON.stringify(currentEarthPeerScope())===JSON.stringify(current)){status.textContent='Current context unavailable: '+String(e.message||e);summary.replaceChildren();}}
    finally{busy=false;controller=null;reset();show();}
  });
  window.addEventListener('earth-change-staged',reset);window.addEventListener('earth-change-complete',reset);
  // Existing draft input handlers invalidate the result synchronously. Defer this reset
  // until their own handler has run, so an in-flight peer cannot attach to a changed scope.
  document.getElementById('earth-change-form')?.addEventListener('input',()=>queueMicrotask(reset));
  reset();show();
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initEarthPeerContext(),{once:true});else initEarthPeerContext();
}
