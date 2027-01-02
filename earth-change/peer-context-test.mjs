import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {earthPeerScope,createEarthPeerReader} from './peer-context.js';
import {scopeTicket,assertCurrent,assertAction,ACTION,BRIDGE,PEER_URL,scopedBridge} from '../customs-integration.js';
import {ActionBridgeClient} from '../runtime/action-transport.js';
import {approveScope,clearApproval,getApproved} from '../site-actions.js';
import {DEFAULT_SCOPE} from '../scope.js';
import {deriveGrid} from './grid.js';
const completed=JSON.parse(fs.readFileSync(new URL('../fixtures/earth-change-jamnagar-evidence.json',import.meta.url),'utf8')).liveEvidence;
const binding=earthPeerScope(completed,12);
const publicSchema={type:'object',additionalProperties:false,required:['lat','lon'],properties:{lat:{type:'number'},lon:{type:'number'}}};
const catalog=[{name:ACTION,effect:'read',availability:'bridge',inputSchema:publicSchema}];
const report={verdict:{code:'FIXTURE'},guard:{decision:'isolated test only'},identity:{hash:'fixture-hash'}};
test('only verified completed live result with exact projected grid may enable independent current read',()=>{
 assert.deepEqual(binding.peerCoordinates,{lat:22.5,lon:70.1});
 for(const value of [null,{...completed,status:'recorded-replay'},{...completed,transport:{}},{...completed,grid:{...completed.grid,bboxMeters:[0,0,1000,1000]}},{...completed,scenes:[completed.scenes[0]]}])assert.equal(earthPeerScope(value,12),null);
 assert.equal(earthPeerScope(completed,undefined),null);
});
test('Earth context scope ticket is separate from metadata approval; stale, changed, replay or private data refused',()=>{
 approveScope(DEFAULT_SCOPE);const original=getApproved();let current=binding;
 const ticket=scopeTicket(binding,()=>current);assert.deepEqual(getApproved(),original);assert.doesNotThrow(()=>assertCurrent(ticket));
 const good={name:ACTION,args:ticket.coordinates,slyData:{}};assert.doesNotThrow(()=>assertAction(good,ticket));
 for(const bad of [{...good,args:{...good.args,region:'Jamnagar'}},{...good,args:{lat:22.47292,lon:70.06673}},{...good,slyData:{token:'synthetic'}},{...good,name:'write'}])assert.throws(()=>assertAction(bad,ticket));
 ticket.used=true;assert.throws(()=>assertAction(good,ticket));current={...binding,revision:13};assert.throws(()=>assertCurrent(ticket));assert.throws(()=>scopeTicket(binding,()=>current));assert.deepEqual(getApproved(),original);clearApproval();
});
test('unchecked, missing and stale consent fail before guard or partner network egress',async()=>{
 let opens=0,current=binding;const read=createEarthPeerReader({readCurrent:()=>current,openPartner:async()=>{opens++;throw Error('should never open')}});
 await assert.rejects(()=>read({consented:false,expected:binding}));await assert.rejects(()=>read({consented:true}));current={...binding,revision:13};await assert.rejects(()=>read({consented:true,expected:binding}));assert.equal(opens,0);
});
test('strict scoped transport sends only reviewed coarse coordinates, returns projected telemetry and discards changed results (fixture)',async()=>{
 let current=binding,opens=0;const requests=[],events=[],original=ActionBridgeClient.prototype.request;
 const clean={source:'Open-Meteo Air Quality API',sourceUrl:'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=22.5&longitude=70.1',fetchedAt:'2027-01-02T16:50:00Z',observedAt:'2027-01-02T16:00',privacyCell:{coarseLat:22.5,coarseLon:70.1,precisionKm:11.1},usAqi:42,pm25:20,extra:'untrusted fixture field'};
 ActionBridgeClient.prototype.request=async function(type,payload){requests.push({type,payload});if(type==='catalog')return catalog;if(type==='execute')return clean;throw Error('unexpected action');};
 try{
  const openPartner=async(address,{ActionBridgeClient:Client})=>{opens++;assert.equal(address,PEER_URL);const bridge=new Client(BRIDGE,'fixture'),actions=await bridge.request('catalog');return {network:PEER_URL,bridge:BRIDGE,actions,report,call:(name,args,{slyData})=>bridge.request('execute',{name,args,slyData,requestId:'fixture-only'})}};
  const read=createEarthPeerReader({readCurrent:()=>current,openPartner});
  const result=await read({consented:true,expected:binding,event:(stage,d)=>events.push({stage,...d})});
  assert.equal(opens,1);assert.deepEqual(requests.filter(x=>x.type==='execute'),[{type:'execute',payload:{name:ACTION,args:{lat:22.5,lon:70.1},slyData:{},requestId:'fixture-only'}}]);assert.equal(result.status,'current-context-only');assert.equal(result.payload.usAqi,42);assert.equal(result.payload.extra,undefined);assert.equal(events.at(-1).stage,'peer-read-succeeded');
  const staleRead=createEarthPeerReader({readCurrent:()=>current,openPartner:async(...a)=>{const peer=await openPartner(...a);current={...binding,revision:14};return peer;}});
  await assert.rejects(()=>staleRead({consented:true,expected:binding}),/scope changed/i);assert.equal(requests.filter(x=>x.type==='execute').length,1);
 }finally{ActionBridgeClient.prototype.request=original;}
});

// Synthetic variants derive the expected spatial binding from the real public centre;
// they are contract fixtures only and are NOT evidence of a 3/5km raster acquisition.
function widthFixture(widthKm){const scope={...completed.scope,widthKm},g=deriveGrid(scope);return {...completed,scope,grid:{...completed.grid,crs:`EPSG:${g.epsg}`,bboxMeters:g.bboxMeters,center:g.center,widthKm,shape:[widthKm*100,widthKm*100]}}}
test('reviewed 1, 3 and 5km square width is locally bound to exact centre and bbox; coarse peer arguments remain identical',()=>{
 assert.equal(binding.widthKm,1);const results=[1,3,5].map(width=>earthPeerScope(widthFixture(width),12));
 for(const [i,width] of [1,3,5].entries()){const r=results[i];assert.ok(r);assert.equal(r.widthKm,width);assert.equal(r.grid.bboxMeters[2]-r.grid.bboxMeters[0],width*1000);assert.equal(r.grid.bboxMeters[3]-r.grid.bboxMeters[1],width*1000);assert.deepEqual(r.peerCoordinates,binding.peerCoordinates);}
 assert.notDeepEqual(results[0],results[1]);assert.notDeepEqual(results[1],results[2]);
 for(const widthKm of [null,'3',0,2,4,6,NaN])assert.equal(earthPeerScope({...completed,scope:{...completed.scope,widthKm}},12),null);
 const three=widthFixture(3);for(const x of [{...three,scope:{...three.scope,widthKm:5}},{...three,grid:{...three.grid,widthKm:1}},{...three,grid:{...three.grid,shape:[100,100]}},{...three,grid:{...three.grid,center:{...three.grid.center,longitude:three.grid.center.longitude+0.00001}}},{...three,grid:{...three.grid,bboxMeters:binding.grid.bboxMeters}},{...three,grid:{...three.grid,pixelSizeMeters:20}},{...three,scope:completed.scope}])assert.equal(earthPeerScope(x,12),null);
});
test('changing only reviewed width invalidates previous peer consent before any guard contact even when coarse cell unchanged',async()=>{
 let opens=0,current=earthPeerScope(widthFixture(1),12);const old=current;const read=createEarthPeerReader({readCurrent:()=>current,openPartner:async()=>{opens++;throw Error('must not open')}});current=earthPeerScope(widthFixture(3),12);assert.deepEqual(current.peerCoordinates,old.peerCoordinates);await assert.rejects(()=>read({consented:true,expected:old}),/approve one current context read/i);assert.equal(opens,0);
});
